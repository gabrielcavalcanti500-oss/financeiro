import { connection } from "next/server";
import { Plus, Repeat } from "lucide-react";
import { Collapsible } from "@/components/ui/collapsible";
import { categoryIcon } from "@/lib/finance/category-icons";
import { currentYearMonth, shortMonthLabel } from "@/lib/finance/dates";
import { formatBRL, sumMoney } from "@/lib/finance/money";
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

function RuleSection({ title, rules }: { title: string; rules: Rule[] }) {
    if (rules.length === 0) return null;
    return (
        <section>
            <h2 className="flex items-center gap-2 px-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
                {title}
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium normal-case text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                    {rules.length}
                </span>
            </h2>
            <ul className="mt-2 divide-y divide-gray-100 overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-900">
                {rules.map((r) => {
                    const Icon = categoryIcon(r.category?.name ?? "");
                    const color = r.category?.color ?? "#94a3b8";
                    const isIncome = r.type === "income";
                    return (
                        <li key={r.id} className="flex items-center gap-3 p-4">
                            <span
                                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
                                style={{ backgroundColor: `${color}26`, color }}
                            >
                                <Icon className="h-5 w-5" />
                            </span>
                            <div className="min-w-0 flex-1">
                                <p className="truncate font-medium">{r.description}</p>
                                <p className="truncate text-xs text-gray-500">
                                    Todo dia {r.day_of_month} · {r.card ? `Cartão ${r.card.name}` : (r.account?.name ?? "Conta")} · desde{" "}
                                    <span className="capitalize">{monthText(r.start_month)}</span>
                                    {r.end_month && (
                                        <>
                                            {" "}
                                            até <span className="capitalize">{monthText(r.end_month)}</span>
                                        </>
                                    )}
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
        </section>
    );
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
    const expenses = rules.filter((r) => r.type === "expense");
    const incomes = rules.filter((r) => r.type === "income");
    const expenseTotal = sumMoney(expenses.map((r) => Number(r.amount)));
    const incomeTotal = sumMoney(incomes.map((r) => Number(r.amount)));

    return (
        <div className="space-y-5">
            {rules.length > 0 && (
                <section className="relative overflow-hidden rounded-3xl bg-linear-to-br from-green-600 via-green-600 to-emerald-700 p-5 text-white shadow-lg shadow-green-900/10 dark:from-green-700 dark:via-green-800 dark:to-gray-900">
                    <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
                    <div aria-hidden className="pointer-events-none absolute -bottom-16 right-12 h-40 w-40 rounded-full bg-white/5" />
                    <p className="relative flex items-center gap-1.5 text-sm font-medium text-green-100">
                        <Repeat className="h-4 w-4" />
                        Despesas fixas por mês
                    </p>
                    <p className="relative mt-1 text-3xl font-bold tracking-tight tabular-nums">{formatBRL(expenseTotal)}</p>
                    {incomes.length > 0 && (
                        <p className="relative mt-3 inline-block rounded-full bg-black/15 px-3 py-1.5 text-xs font-medium">
                            Receitas fixas {formatBRL(incomeTotal)}
                        </p>
                    )}
                </section>
            )}

            <Collapsible icon={Plus} title="Adicionar conta fixa" defaultOpen={rules.length === 0}>
                <RecurringForm
                    accounts={accountsRes.data ?? []}
                    cards={cardsRes.data ?? []}
                    categories={(categoriesRes.data ?? []) as { id: string; name: string; type: "income" | "expense" }[]}
                    defaultMonth={`${year}-${String(month).padStart(2, "0")}`}
                />
            </Collapsible>

            {rules.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-gray-300 p-8 text-center dark:border-gray-700">
                    <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400">
                        <Repeat className="h-6 w-6" />
                    </span>
                    <p className="mt-3 font-semibold">Nenhuma conta fixa ainda</p>
                    <p className="mt-1 text-sm text-gray-500">Aluguel, internet, assinaturas, salário: cadastre uma vez só.</p>
                </div>
            ) : (
                <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
                    <RuleSection title="Despesas fixas" rules={expenses} />
                    <RuleSection title="Receitas fixas" rules={incomes} />
                </div>
            )}
        </div>
    );
}