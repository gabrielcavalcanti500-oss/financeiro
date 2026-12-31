import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, CalendarClock } from "@/components/ui/icons";
import { BillRow, type Bill } from "@/components/bills/bill-row";
import { todayISO } from "@/lib/finance/dates";
import { ensureRecurring } from "@/lib/finance/recurring";
import { createClient } from "@/lib/supabase/server";
import { panelClass } from "@/lib/ui/form-styles";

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
        <section className={`${panelClass} min-w-0 animate-fade-up px-0 sm:px-0`}>
            <div className="flex items-center justify-between gap-2 px-4 sm:px-5">
                <h2 className="flex min-w-0 items-center gap-2.5 text-base font-semibold">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-500/12 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                        <CalendarClock className="h-[1.15rem] w-[1.15rem]" />
                    </span>
                    <span className="truncate">Próximos vencimentos</span>
                </h2>
                <Link
                    href="/a-pagar"
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-600 transition hover:text-emerald-700 hover:underline dark:text-emerald-400"
                >
                    Ver todos <ArrowRight className="h-3.5 w-3.5" />
                </Link>
            </div>
            <ul className="mt-2 divide-y divide-gray-100 px-4 sm:px-5 dark:divide-gray-800">
                {bills.map((b) => (
                    <BillRow key={b.id} bill={b} today={today} compact />
                ))}
            </ul>
        </section>
    );
}
