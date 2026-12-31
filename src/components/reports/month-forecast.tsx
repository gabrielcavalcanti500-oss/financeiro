import Link from "next/link";
import { CalendarClock, Check, ChevronRight, CreditCard, ListChecks, type LucideIcon } from "@/components/ui/icons";
import { Collapsible } from "@/components/ui/collapsible";
import { categoryIcon } from "@/lib/finance/category-icons";
import {
    currentYearMonth,
    formatDateBR,
    invoiceDueISO,
    monthLabel,
    monthRange,
    shortMonthLabel,
    todayISO,
} from "@/lib/finance/dates";
import { formatBRL, sumMoney } from "@/lib/finance/money";
import { ensureRecurring } from "@/lib/finance/recurring";
import { createClient } from "@/lib/supabase/server";
import { panelClass } from "@/lib/ui/form-styles";
import { ReportHero } from "./report-hero";

type Pending = {
    id: string;
    type: "income" | "expense";
    description: string;
    amount: number | string;
    transaction_date: string;
    category: { name: string; color: string } | null;
};

type Entry = {
    key: string;
    kind: "bill" | "income" | "invoice";
    label: string;
    date: string;
    amount: number;
    icon: LucideIcon;
    color: string;
    href?: string;
};

function Line({
    label,
    value,
    sign,
    strong = false,
}: {
    label: string;
    value: number;
    sign: "+" | "−" | "";
    strong?: boolean;
}) {
    return (
        <div className={`flex items-center justify-between gap-3 py-2.5 ${strong ? "font-semibold" : "text-sm"}`}>
            <span className={strong ? "" : "text-gray-600 dark:text-gray-400"}>{label}</span>
            <span
                className={`shrink-0 tabular-nums ${sign === "+" ? "text-brand-600 dark:text-brand-400" : sign === "−" ? "text-red-600 dark:text-red-400" : ""}`}
            >
                {sign}
                {formatBRL(Math.abs(value))}
            </span>
        </div>
    );
}

export async function MonthForecast({ year, month }: { year: number; month: number }) {
    const supabase = await createClient();
    await ensureRecurring(supabase);

    const today = todayISO();
    const now = currentYearMonth();
    const { end } = monthRange(year, month); // primeiro dia do mês seguinte (exclusivo)

    const [balancesRes, pendingRes, cardsRes, invoicesRes] = await Promise.all([
        supabase.from("account_balances").select("balance").eq("is_archived", false),
        supabase
            .from("transactions")
            .select("id, type, description, amount, transaction_date, category:categories(name, color)")
            .eq("status", "pending")
            .in("type", ["income", "expense"])
            .is("card_id", null)
            .lt("transaction_date", end)
            .order("transaction_date", { ascending: true })
            .limit(300),
        supabase.from("card_summary").select("card_id, name, closing_day, due_day"),
        supabase.from("card_invoices").select("card_id, invoice_year, invoice_month, total, paid"),
    ]);

    const failed = balancesRes.error ?? pendingRes.error ?? cardsRes.error ?? invoicesRes.error;
    if (failed) {
        console.error("previsao:", failed.code, failed.message);
        return null; // a previsão é um extra: se falhar, o relatório continua normal
    }

    const balance = sumMoney((balancesRes.data ?? []).map((b: { balance: number | string }) => Number(b.balance)));
    const pending = (pendingRes.data ?? []) as unknown as Pending[];

    const cardById = new Map(
        (cardsRes.data ?? []).map((c: { card_id: string; name: string; closing_day: number; due_day: number }) => [
            c.card_id,
            c,
        ])
    );

    const entries: Entry[] = [];

    for (const p of pending) {
        const isIncome = p.type === "income";
        entries.push({
            key: `t-${p.id}`,
            kind: isIncome ? "income" : "bill",
            label: p.description,
            date: p.transaction_date,
            amount: Number(p.amount),
            icon: categoryIcon(p.category?.name ?? ""),
            color: p.category?.color ?? "#94a3b8",
        });
    }

    // Faturas em aberto: entram as que vencem até o fim do mês; as demais viram aviso.
    let laterInvoices = 0;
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

        const dueISO = invoiceDueISO(i.invoice_year, i.invoice_month, card.closing_day, card.due_day);
        if (dueISO < end) {
            entries.push({
                key: `i-${i.card_id}-${i.invoice_year}-${i.invoice_month}`,
                kind: "invoice",
                label: `Fatura ${card.name} · ${shortMonthLabel(i.invoice_year, i.invoice_month)}`,
                date: dueISO,
                amount: remaining,
                icon: CreditCard,
                color: "#6366f1",
                href: `/cartoes/${i.card_id}?ano=${i.invoice_year}&mes=${i.invoice_month}`,
            });
        } else {
            laterInvoices = sumMoney([laterInvoices, remaining]);
        }
    }

    entries.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

    const bills = entries.filter((e) => e.kind === "bill");
    const invoices = entries.filter((e) => e.kind === "invoice");
    const incomes = entries.filter((e) => e.kind === "income");

    const billsTotal = sumMoney(bills.map((e) => e.amount));
    const invoicesTotal = sumMoney(invoices.map((e) => e.amount));
    const incomeTotal = sumMoney(incomes.map((e) => e.amount));
    const toPay = sumMoney([billsTotal, invoicesTotal]);
    const forecast = sumMoney([balance, -toPay, incomeTotal]);
    const negative = forecast < 0;

    const monthsAhead = year * 12 + month - (now.year * 12 + now.month);

    return (
        <div className="space-y-4">
            <h2 className="flex items-center gap-2 px-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
                <CalendarClock className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                Previsão do mês
            </h2>

            <ReportHero
                label={`Saldo previsto no fim de ${monthLabel(year, month)}`}
                value={formatBRL(forecast)}
                positive={!negative}
                badge={
                    negative ? (
                        <span className="inline-flex items-center rounded-full bg-black/25 px-3 py-1.5 text-xs font-semibold text-white">
                            Faltam {formatBRL(Math.abs(forecast))} para cobrir tudo
                        </span>
                    ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5 text-xs font-semibold text-white">
                            <Check className="h-3.5 w-3.5" />
                            Contas do mês cobertas
                        </span>
                    )
                }
                footer={
                    <div className="flex flex-wrap gap-2 text-xs font-medium">
                        <span className="rounded-full bg-white/15 px-3 py-1.5">
                            Saldo hoje {formatBRL(balance)}
                        </span>
                        <span className="rounded-full bg-white/15 px-3 py-1.5">
                            A pagar {formatBRL(toPay)}
                        </span>
                        <span className="rounded-full bg-white/15 px-3 py-1.5">
                            A receber {formatBRL(incomeTotal)}
                        </span>
                    </div>
                }
            />

            <section className={`${panelClass} animate-fade-up`}>
                <h2 className="font-semibold">Como chegamos nesse valor</h2>
                <p className="text-xs text-gray-500">Entradas e saídas ainda pendentes</p>
                <div className="mt-2 divide-y divide-gray-100 dark:divide-gray-800">
                    <Line label="Saldo de hoje (contas ativas)" value={balance} sign="" />
                    <Line label={`Contas e boletos pendentes (${bills.length})`} value={billsTotal} sign="−" />
                    <Line label={`Faturas de cartão a vencer (${invoices.length})`} value={invoicesTotal} sign="−" />
                    <Line label={`Receitas a receber (${incomes.length})`} value={incomeTotal} sign="+" />
                    <Line label="Saldo previsto" value={forecast} sign="" strong />
                </div>

                {laterInvoices > 0 && (
                    <p className="mt-3 rounded-xl bg-gray-50 p-3 text-xs text-gray-500 dark:bg-gray-800/60">
                        Mais {formatBRL(laterInvoices)} em faturas de cartão vencem depois deste mês e não entram na conta.
                    </p>
                )}
                {monthsAhead > 2 && (
                    <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-700 dark:bg-amber-950 dark:text-amber-400">
                        As contas fixas só são previstas 2 meses à frente, então este mês pode estar incompleto.
                    </p>
                )}
            </section>

            {entries.length > 0 && (
                <Collapsible icon={ListChecks} title={`O que entra na previsão (${entries.length})`}>
                    <ul className="-my-2 divide-y divide-gray-100 dark:divide-gray-800">
                        {entries.map((e) => {
                            const Icon = e.icon;
                            const overdue = e.date < today;
                            const isIncome = e.kind === "income";
                            const row = (
                                <>
                                    <span
                                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                                        style={{ backgroundColor: `${e.color}26`, color: e.color }}
                                    >
                                        <Icon className="h-5 w-5" />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate font-medium">{e.label}</p>
                                        <p className="truncate text-xs text-gray-500">
                                            {formatDateBR(e.date).slice(0, 5)}
                                            {overdue && <span className="ml-1.5 font-medium text-red-600">· atrasada</span>}
                                        </p>
                                    </div>
                                    <span
                                        className={`shrink-0 font-semibold tabular-nums ${isIncome ? "text-brand-600 dark:text-brand-400" : "text-red-600 dark:text-red-400"}`}
                                    >
                                        {isIncome ? "+" : "−"}
                                        {formatBRL(e.amount)}
                                    </span>
                                    {e.href && <ChevronRight className="h-4 w-4 shrink-0 text-gray-400" />}
                                </>
                            );
                            return (
                                <li key={e.key}>
                                    {e.href ? (
                                        <Link href={e.href} className="flex items-center gap-3 py-3 transition hover:opacity-80">
                                            {row}
                                        </Link>
                                    ) : (
                                        <div className="flex items-center gap-3 py-3">{row}</div>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </Collapsible>
            )}
        </div>
    );
}
