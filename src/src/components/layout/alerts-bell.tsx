import Link from "next/link";
import { connection } from "next/server";
import { Bell } from "lucide-react";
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
            className="relative flex h-10 w-10 items-center justify-center rounded-full border border-gray-200/80 bg-white text-gray-600 shadow-sm transition hover:bg-gray-100 active:scale-95 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
        >
            <Bell className="h-5 w-5" />
            {count > 0 && (
                <span
                    className={`absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-bold text-white ring-2 ring-gray-50 dark:ring-gray-950 ${overdue > 0 ? "bg-red-500" : "bg-amber-500"
                        }`}
                >
                    {count > 9 ? "9+" : count}
                </span>
            )}
        </Link>
    );
}