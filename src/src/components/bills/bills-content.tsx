import Link from "next/link";
import { connection } from "next/server";
import { CalendarCheck, ChevronRight, CreditCard } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import {
    addDaysISO,
    daysBetweenISO,
    formatDateBR,
    invoiceDueISO,
    shortMonthLabel,
    todayISO,
} from "@/lib/finance/dates";
import { DUE_TONE_CLASS, dueText } from "@/lib/finance/due";
import { formatBRL, sumMoney } from "@/lib/finance/money";
import { ensureRecurring } from "@/lib/finance/recurring";
import { BillRow, type Bill } from "./bill-row";

type InvoiceItem = {
    cardId: string;
    cardName: string;
    year: number;
    month: number;
    remaining: number;
    dueISO: string;
};

type Item = { date: string; bill?: Bill; invoice?: InvoiceItem };

const LIST =
    "divide-y divide-gray-100 overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-900";

function InvoiceRow({ inv, today }: { inv: InvoiceItem; today: string }) {
    const due = dueText(daysBetweenISO(today, inv.dueISO), "expense");
    return (
        <li>
            <Link
                href={`/cartoes/${inv.cardId}?ano=${inv.year}&mes=${inv.month}`}
                className="flex items-center gap-3 p-4 transition hover:bg-gray-50 dark:hover:bg-gray-800/50"
            >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
                    <CreditCard className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">
                        Fatura {inv.cardName} · <span className="capitalize">{shortMonthLabel(inv.year, inv.month)}</span>
                    </p>
                    <p className="truncate text-xs text-gray-500">
                        {formatDateBR(inv.dueISO).slice(0, 5)} · <span className={DUE_TONE_CLASS[due.tone]}>{due.text}</span>
                    </p>
                </div>
                <span className="shrink-0 font-semibold tabular-nums text-red-600 dark:text-red-400">
                    −{formatBRL(inv.remaining)}
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-gray-400" />
            </Link>
        </li>
    );
}

export async function BillsContent() {
    await connection();

    const supabase = await createClient();
    await ensureRecurring(supabase);
    const today = todayISO();

    const [pendingRes, cardsRes, invoicesRes] = await Promise.all([
        supabase
            .from("transactions")
            .select(
                "id, type, description, amount, transaction_date, recurring_id, " +
                "account:financial_accounts!transactions_account_id_fkey(name), category:categories(name, color)"
            )
            .eq("status", "pending")
            .in("type", ["income", "expense"])
            .is("card_id", null)
            .order("transaction_date", { ascending: true })
            .limit(300),
        supabase.from("card_summary").select("card_id, name, closing_day, due_day"),
        supabase.from("card_invoices").select("card_id, invoice_year, invoice_month, total, paid"),
    ]);

    const failed = pendingRes.error ?? cardsRes.error ?? invoicesRes.error;
    if (failed) {
        console.error("a pagar:", failed.code, failed.message);
        return (
            <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
                Não foi possível carregar. Verifique se a migration das contas fixas foi aplicada.
            </p>
        );
    }

    const bills = (pendingRes.data ?? []) as unknown as Bill[];
    const cardById = new Map(
        (cardsRes.data ?? []).map((c: { card_id: string; name: string; closing_day: number; due_day: number }) => [
            c.card_id,
            c,
        ])
    );

    const invoiceItems: InvoiceItem[] = [];
    for (const i of (invoicesRes.data ?? []) as {
        card_id: string;
        invoice_year: number;
        invoice_month: number;
        total: number | string;
        paid: number | string;
    }[]) {
        const card = cardById.get(i.card_id);
        const remaining = sumMoney([Number(i.total), -Number(i.paid)]);
        if (!card || Math.round(remaining * 100) <= 0) continue;
        invoiceItems.push({
            cardId: i.card_id,
            cardName: card.name,
            year: i.invoice_year,
            month: i.invoice_month,
            remaining,
            dueISO: invoiceDueISO(i.invoice_year, i.invoice_month, card.closing_day, card.due_day),
        });
    }

    const items: Item[] = [
        ...bills.map((bill): Item => ({ date: bill.transaction_date, bill })),
        ...invoiceItems.map((invoice): Item => ({ date: invoice.dueISO, invoice })),
    ].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

    const weekEnd = addDaysISO(today, 7);
    const monthEnd = addDaysISO(today, 30);

    const overdue = items.filter((i) => i.date < today);
    const week = items.filter((i) => i.date >= today && i.date <= weekEnd);
    const later = items.filter((i) => i.date > weekEnd);

    const amountOf = (i: Item) => (i.bill ? Number(i.bill.amount) : (i.invoice?.remaining ?? 0));
    const isPayable = (i: Item) => !i.bill || i.bill.type === "expense";

    const overduePay = sumMoney(overdue.filter(isPayable).map(amountOf));
    const next30Pay = sumMoney(items.filter((i) => i.date >= today && i.date <= monthEnd && isPayable(i)).map(amountOf));
    const next30Receive = sumMoney(
        items.filter((i) => i.date >= today && i.date <= monthEnd && !isPayable(i)).map(amountOf)
    );

    const renderItem = (i: Item) =>
        i.bill ? (
            <BillRow key={`b-${i.bill.id}`} bill={i.bill} today={today} />
        ) : i.invoice ? (
            <InvoiceRow key={`i-${i.invoice.cardId}-${i.invoice.year}-${i.invoice.month}`} inv={i.invoice} today={today} />
        ) : null;

    const sections: { title: string; list: Item[]; tone?: string }[] = [
        { title: "Atrasadas", list: overdue, tone: "text-red-600" },
        { title: "Próximos 7 dias", list: week },
        { title: "Depois", list: later },
    ];

    const hasOverdue = overduePay > 0;

    return (
        <div className="space-y-5">
            <section
                className={`relative overflow-hidden rounded-3xl p-5 text-white shadow-lg shadow-black/10 ${hasOverdue
                    ? "bg-linear-to-br from-red-600 to-rose-700"
                    : "bg-linear-to-br from-green-600 via-green-600 to-emerald-700 dark:from-green-700 dark:via-green-800 dark:to-gray-900"
                    }`}
            >
                <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
                <div aria-hidden className="pointer-events-none absolute -bottom-16 right-12 h-40 w-40 rounded-full bg-white/5" />

                <p className="relative text-sm font-medium text-white/80">A pagar nos próximos 30 dias</p>
                <p className="relative mt-1 text-3xl font-bold tracking-tight tabular-nums">{formatBRL(next30Pay)}</p>

                <div className="relative mt-4 flex flex-wrap gap-2 text-xs font-medium">
                    {hasOverdue && (
                        <span className="rounded-full bg-black/25 px-3 py-1.5">Atrasadas {formatBRL(overduePay)}</span>
                    )}
                    <span className="rounded-full bg-black/15 px-3 py-1.5">A receber {formatBRL(next30Receive)}</span>
                </div>
            </section>

            {items.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-gray-300 p-8 text-center dark:border-gray-700">
                    <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400">
                        <CalendarCheck className="h-6 w-6" />
                    </span>
                    <p className="mt-3 font-semibold">Tudo em dia</p>
                    <p className="mt-1 text-sm text-gray-500">
                        Nada a pagar ou receber por enquanto.{" "}
                        <Link href="/a-pagar/fixas" className="font-medium text-green-600 hover:underline">
                            Cadastrar uma conta fixa
                        </Link>
                    </p>
                </div>
            ) : (
                sections
                    .filter((s) => s.list.length > 0)
                    .map((s) => (
                        <section key={s.title}>
                            <h2
                                className={`flex items-center gap-2 px-1 text-xs font-semibold uppercase tracking-wide ${s.tone ?? "text-gray-500"}`}
                            >
                                {s.title}
                                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium normal-case text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                                    {s.list.length}
                                </span>
                            </h2>
                            <ul className={`mt-2 ${LIST}`}>{s.list.map(renderItem)}</ul>
                        </section>
                    ))
            )}
        </div>
    );
}