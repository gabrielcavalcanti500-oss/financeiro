import Link from "next/link";
import { connection } from "next/server";
import { Bell } from "@/components/ui/icons";
import { addDaysISO, invoiceDueISO, todayISO } from "@/lib/finance/dates";
import { sumMoney } from "@/lib/finance/money";
import { createClient } from "@/lib/supabase/server";

/** Sino: quantas contas e faturas estão atrasadas ou vencem em até 3 dias. */
export async function AlertsBell() {
    await connection();

    const supabase = await createClient();
    const today = todayISO();
    const limit = addDaysISO(today, 3);

    const [pendingRes, cardsRes, invoicesRes] = await Promise.all([
        supabase
            .from("transactions")
            .select("id, transaction_date")
            .eq("status", "pending")
            .eq("type", "expense")
            .is("card_id", null)
            .lte("transaction_date", limit)
            .limit(100),
        supabase.from("card_summary").select("card_id, closing_day, due_day"),
        supabase.from("card_invoices").select("card_id, invoice_year, invoice_month, total, paid"),
    ]);

    let overdue = 0;
    let soon = 0;

    if (!pendingRes.error) {
        for (const t of (pendingRes.data ?? []) as { transaction_date: string }[]) {
            if (t.transaction_date < today) overdue++;
            else soon++;
        }
    }

    if (!cardsRes.error && !invoicesRes.error) {
        const cardById = new Map(
            (cardsRes.data ?? []).map((c: { card_id: string; closing_day: number; due_day: number }) => [c.card_id, c])
        );
        for (const i of (invoicesRes.data ?? []) as {
            card_id: string;
            invoice_year: number;
            invoice_month: number;
            total: number | string;
            paid: number | string;
        }[]) {
            const card = cardById.get(i.card_id);
            if (!card || Math.round(sumMoney([Number(i.total), -Number(i.paid)]) * 100) <= 0) continue;
            const due = invoiceDueISO(i.invoice_year, i.invoice_month, card.closing_day, card.due_day);
            if (due < today) overdue++;
            else if (due <= limit) soon++;
        }
    }

    const count = overdue + soon;
    const label =
        count === 0
            ? "Nenhuma conta atrasada ou vencendo"
            : `${overdue} atrasada(s) e ${soon} vencendo em até 3 dias`;

    return (
        <Link
            href="/a-pagar"
            aria-label={label}
            title={label}
            className="relative flex h-10 w-10 items-center justify-center rounded-full border border-white/70 bg-white/70 text-slate-700 shadow-sm backdrop-blur transition hover:bg-white active:scale-95 dark:border-white/10 dark:bg-white/[0.05] dark:text-gray-300 dark:hover:bg-white/10"
        >
            <Bell className="h-5 w-5" strokeWidth={2} />
            {count > 0 && (
                <span
                    className={`absolute right-2 top-2 h-2.5 w-2.5 rounded-full ring-2 ring-white dark:ring-navy-950 ${overdue > 0 ? "bg-red-500" : "bg-amber-400"
                        }`}
                />
            )}
        </Link>
    );
}
