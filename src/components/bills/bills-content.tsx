import { connection } from "next/server";
import { CircleAlert } from "@/components/ui/icons";
import { createClient } from "@/lib/supabase/server";
import { invoiceDueISO, todayISO } from "@/lib/finance/dates";
import { sumMoney } from "@/lib/finance/money";
import { ensureRecurring } from "@/lib/finance/recurring";
import type { Bill } from "./bill-row";
import { BillsView, type InvoiceItem } from "./bills-view";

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
            <div className="flex items-start gap-3 rounded-3xl border border-rose-200/70 bg-rose-50 p-5 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
                <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" />
                <p>Não foi possível carregar. Verifique se a migration das contas fixas foi aplicada.</p>
            </div>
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

    return <BillsView today={today} bills={bills} invoiceItems={invoiceItems} />;
}
