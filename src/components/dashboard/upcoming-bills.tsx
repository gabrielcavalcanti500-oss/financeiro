import Link from "next/link";
import { connection } from "next/server";
import { BillRow, type Bill } from "@/components/bills/bill-row";
import { todayISO } from "@/lib/finance/dates";
import { ensureRecurring } from "@/lib/finance/recurring";
import { createClient } from "@/lib/supabase/server";

export async function UpcomingBills() {
    await connection();

    const supabase = await createClient();
    await ensureRecurring(supabase);
    const today = todayISO();

    const { data, error } = await supabase
        .from("transactions")
        .select(
            "id, type, description, amount, transaction_date, recurring_id, " +
            "account:financial_accounts!transactions_account_id_fkey(name), category:categories(name, color)"
        )
        .eq("status", "pending")
        .in("type", ["income", "expense"])
        .is("card_id", null)
        .order("transaction_date", { ascending: true })
        .limit(4);

    if (error) {
        console.error("proximos vencimentos:", error.code, error.message);
        return null;
    }

    const bills = (data ?? []) as unknown as Bill[];
    if (bills.length === 0) return null;

    return (
        <section>
            <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Próximos vencimentos</h2>
                <Link href="/a-pagar" className="text-sm font-medium text-green-600 hover:underline">
                    Ver todos
                </Link>
            </div>
            <ul className="mt-3 divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-900">
                {bills.map((b) => (
                    <BillRow key={b.id} bill={b} today={today} />
                ))}
            </ul>
        </section>
    );
}