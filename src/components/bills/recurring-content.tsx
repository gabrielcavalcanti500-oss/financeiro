import { connection } from "next/server";
import { categoryIcon } from "@/lib/finance/category-icons";
import { currentYearMonth, shortMonthLabel } from "@/lib/finance/dates";
import { formatBRL } from "@/lib/finance/money";
import { ensureRecurring } from "@/lib/finance/recurring";
import { createClient } from "@/lib/supabase/server";
import { DeleteRecurringButton } from "./delete-recurring-button";
import { RecurringForm } from "./recurring-form";

type Rule = {
    id: string;
    type: "income" | "expense";
    description: string;
    amount: number | string;
    day_of_month: number;
    start_month: string;
    end_month: string | null;
    account: { name: string } | null;
    card: { name: string } | null;
    category: { name: string; color: string } | null;
};

function monthText(iso: string) {
    const [y, m] = iso.split("-").map(Number);
    return `${shortMonthLabel(y, m)}/${y}`;
}

export async function RecurringContent() {
    await connection();

    const supabase = await createClient();
    await ensureRecurring(supabase);
    const { year, month } = currentYearMonth();

    const [rulesRes, accountsRes, cardsRes, categoriesRes] = await Promise.all([
        supabase
            .from("recurring_transactions")
            .select(
                "id, type, description, amount, day_of_month, start_month, end_month, " +
                "account:financial_accounts(name), card:credit_cards(name), category:categories(name, color)"
            )
            .eq("is_active", true)
            .order("description"),
        supabase.from("financial_accounts").select("id, name").eq("is_archived", false).order("name"),
        supabase.from("credit_cards").select("id, name").order("name"),
        supabase.from("categories").select("id, name, type").order("name"),
    ]);

    const failed = rulesRes.error ?? accountsRes.error ?? cardsRes.error ?? categoriesRes.error;
    if (failed) {
        console.error("contas fixas:", failed.code, failed.message);
        return (
            <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
                Não foi possível carregar. Verifique se a migration das contas fixas foi aplicada.
            </p>
        );
    }

    const rules = (rulesRes.data ?? []) as unknown as Rule[];

    return (
        <div className="space-y-6">
            <RecurringForm
                accounts={accountsRes.data ?? []}
                cards={cardsRes.data ?? []}
                categories={(categoriesRes.data ?? []) as { id: string; name: string; type: "income" | "expense" }[]}
                defaultMonth={`${year}-${String(month).padStart(2, "0")}`}
            />

            <section>
                <h2 className="text-lg font-semibold">Suas contas fixas</h2>
                {rules.length === 0 ? (
                    <p className="mt-3 rounded-2xl border border-dashed border-gray-300 p-6 text-center text-sm text-gray-500 dark:border-gray-700">
                        Nenhuma conta fixa ainda.
                    </p>
                ) : (
                    <ul className="mt-3 divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-900">
                        {rules.map((r) => {
                            const Icon = categoryIcon(r.category?.name ?? "");
                            const color = r.category?.color ?? "#94a3b8";
                            const isIncome = r.type === "income";
                            return (
                                <li key={r.id} className="flex items-center gap-3 p-4">
                                    <span
                                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                                        style={{ backgroundColor: `${color}26`, color }}
                                    >
                                        <Icon className="h-5 w-5" />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate font-medium">{r.description}</p>
                                        <p className="truncate text-xs text-gray-500">
                                            Todo dia {r.day_of_month} · {r.card ? `Cartão ${r.card.name}` : (r.account?.name ?? "Conta")} · desde{" "}
                                            {monthText(r.start_month)}
                                            {r.end_month && ` até ${monthText(r.end_month)}`}
                                        </p>
                                    </div>
                                    <span
                                        className={`shrink-0 font-semibold tabular-nums ${isIncome ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"
                                            }`}
                                    >
                                        {isIncome ? "+" : "−"}
                                        {formatBRL(Number(r.amount))}
                                    </span>
                                    <DeleteRecurringButton id={r.id} name={r.description} />
                                </li>
                            );
                        })}
                    </ul>
                )}
            </section>
        </div>
    );
}