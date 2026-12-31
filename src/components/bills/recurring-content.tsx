import { connection } from "next/server";
import {
    ArrowDownRight,
    ArrowUpRight,
    CalendarDays,
    CircleAlert,
    CreditCard,
    Landmark,
    Plus,
    Repeat,
} from "@/components/ui/icons";
import { Collapsible } from "@/components/ui/collapsible";
import { categoryIcon } from "@/lib/finance/category-icons";
import { currentYearMonth, shortMonthLabel } from "@/lib/finance/dates";
import { formatBRL, sumMoney } from "@/lib/finance/money";
import { ensureRecurring } from "@/lib/finance/recurring";
import { createClient } from "@/lib/supabase/server";
import { DeleteRecurringButton } from "./delete-recurring-button";
import { PauseRecurringButton } from "./pause-recurring-button";
import { RecurringForm } from "./recurring-form";

export type Rule = {
    id: string;
    type: "income" | "expense";
    description: string;
    amount: number | string;
    day_of_month: number;
    start_month: string;
    end_month: string | null;
    is_active: boolean;
    account: { name: string } | null;
    card: { name: string } | null;
    category: { name: string; color: string } | null;
};

const LIST =
    "divide-y divide-slate-100 overflow-hidden rounded-3xl border border-gray-200/70 bg-white/90 shadow-[0_18px_45px_-28px_rgba(15,50,95,0.35)] backdrop-blur-sm dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-900";

function monthText(iso: string) {
    const [y, m] = iso.split("-").map(Number);
    return `${shortMonthLabel(y, m)}/${y}`;
}

function RuleSection({ title, rules, tone }: { title: string; rules: Rule[]; tone: "expense" | "income" }) {
    if (rules.length === 0) return null;
    const isExpense = tone === "expense";
    const Icon = isExpense ? ArrowDownRight : ArrowUpRight;
    const activeRules = rules.filter((r) => r.is_active);
    const total = sumMoney(activeRules.map((r) => Number(r.amount)));

    return (
        <section className="animate-fade-up">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1">
                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-gray-200">
                    <span
                        className={`flex h-7 w-7 items-center justify-center rounded-full ${isExpense
                            ? "bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400"
                            : "bg-emerald-100 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400"
                            }`}
                    >
                        <Icon className="h-3.5 w-3.5" />
                    </span>
                    {title}
                    <span className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-semibold text-slate-500 ring-1 ring-slate-900/5 dark:bg-gray-900 dark:text-gray-400 dark:ring-white/10">
                        {rules.length}
                    </span>
                </h2>
                <span className="text-xs text-slate-500 dark:text-gray-400">
                    Total{" "}
                    <span className={`font-bold tabular-nums ${isExpense ? "text-rose-500 dark:text-rose-400" : "text-emerald-600 dark:text-emerald-400"}`}>
                        {formatBRL(total)}
                    </span>
                </span>
            </div>
            <ul className={LIST}>
                {rules.map((r) => {
                    const CatIcon = categoryIcon(r.category?.name ?? "");
                    const color = r.category?.color ?? "#94a3b8";
                    const isIncome = r.type === "income";
                    return (
                        <li
                            key={r.id}
                            className={`flex items-center gap-3 px-4 py-3.5 transition hover:bg-emerald-50/40 dark:hover:bg-gray-800/40 sm:gap-3.5 sm:px-5 ${
                                r.is_active ? "" : "opacity-60"
                            }`}
                        >
                            <span
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full sm:h-11 sm:w-11"
                                style={{ backgroundColor: `${color}20`, color }}
                            >
                                <CatIcon className="h-5 w-5" />
                            </span>
                            <div className="min-w-0 flex-1">
                                <p className="flex min-w-0 items-center gap-1.5 text-sm font-semibold text-slate-800 dark:text-gray-100">
                                    <span className="truncate">{r.description}</span>
                                    {!r.is_active && (
                                        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase leading-none tracking-wide text-slate-500 dark:bg-gray-800 dark:text-gray-400">
                                            Pausada
                                        </span>
                                    )}
                                </p>
                                <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-slate-500 dark:text-gray-400">
                                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10.5px] font-semibold leading-none text-slate-600 dark:bg-gray-800 dark:text-gray-300">
                                        <CalendarDays className="h-3 w-3" />
                                        Dia {r.day_of_month}
                                    </span>
                                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10.5px] font-semibold leading-none text-slate-600 dark:bg-gray-800 dark:text-gray-300">
                                        {r.card ? <CreditCard className="h-3 w-3" /> : <Landmark className="h-3 w-3" />}
                                        {r.card ? r.card.name : (r.account?.name ?? "Conta")}
                                    </span>
                                    <span className="whitespace-nowrap">
                                        Desde {monthText(r.start_month)}
                                        {r.end_month && <> até {monthText(r.end_month)}</>}
                                    </span>
                                </div>
                            </div>
                            <span
                                className={`shrink-0 text-sm font-bold tabular-nums ${isIncome ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500 dark:text-rose-400"
                                    }`}
                            >
                                {isIncome ? "+" : "−"}
                                {formatBRL(Number(r.amount))}
                            </span>
                            <div className="flex shrink-0 items-center">
                                <PauseRecurringButton id={r.id} name={r.description} active={r.is_active} />
                                <DeleteRecurringButton id={r.id} name={r.description} />
                            </div>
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

    const [rulesRes, accountsRes, cardsRes, categoriesRes] = await Promise.all([
        supabase
            .from("recurring_transactions")
            .select(
                "id, type, description, amount, day_of_month, start_month, end_month, is_active, " +
                "account:financial_accounts(name), card:credit_cards(name), category:categories(name, color)"
            )
            .order("is_active", { ascending: false })
            .order("description"),
        supabase.from("financial_accounts").select("id, name").eq("is_archived", false).order("name"),
        supabase.from("credit_cards").select("id, name").order("name"),
        supabase.from("categories").select("id, name, type").order("name"),
    ]);

    const failed = rulesRes.error ?? accountsRes.error ?? cardsRes.error ?? categoriesRes.error;
    if (failed) {
        console.error("contas fixas:", failed.code, failed.message);
        return (
            <div className="flex items-start gap-3 rounded-3xl border border-rose-200/70 bg-rose-50 p-5 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
                <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" />
                <p>Não foi possível carregar. Verifique se a migration das contas fixas foi aplicada.</p>
            </div>
        );
    }

    const rules = (rulesRes.data ?? []) as unknown as Rule[];

    return (
        <RecurringView
            rules={rules}
            accounts={accountsRes.data ?? []}
            cards={cardsRes.data ?? []}
            categories={(categoriesRes.data ?? []) as { id: string; name: string; type: "income" | "expense" }[]}
        />
    );
}

/** Apresentação da tela (separada da busca de dados para facilitar testes/preview). */
export function RecurringView({
    rules,
    accounts,
    cards,
    categories,
}: {
    rules: Rule[];
    accounts: { id: string; name: string }[];
    cards: { id: string; name: string }[];
    categories: { id: string; name: string; type: "income" | "expense" }[];
}) {
    const { year, month } = currentYearMonth();
    const expenses = rules.filter((r) => r.type === "expense");
    const incomes = rules.filter((r) => r.type === "income");
    const activeRules = rules.filter((r) => r.is_active);
    const activeExpenses = activeRules.filter((r) => r.type === "expense");
    const pausedCount = rules.length - activeRules.length;
    const expenseTotal = sumMoney(activeExpenses.map((r) => Number(r.amount)));
    const incomeTotal = sumMoney(activeRules.filter((r) => r.type === "income").map((r) => Number(r.amount)));
    const fixedBalance = sumMoney([incomeTotal, -expenseTotal]);

    return (
        <div className="space-y-5 sm:space-y-6">
            {rules.length > 0 && (
                <section
                    className="relative overflow-hidden rounded-[2rem] p-5 text-white shadow-[0_30px_60px_-28px_rgba(15,50,95,0.7)] ring-1 ring-white/10 sm:p-7"
                    style={{ backgroundImage: "linear-gradient(125deg, #0c162a 0%, #123a5c 48%, #0b86d4 100%)" }}
                >
                    <div aria-hidden className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
                    <div aria-hidden className="pointer-events-none absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-white/5 blur-3xl" />
                    <div
                        aria-hidden
                        className="pointer-events-none absolute -right-10 top-1/2 hidden h-60 w-60 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] sm:flex"
                    >
                        <Repeat className="h-24 w-24 text-white/10" />
                    </div>

                    <div className="relative">
                        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-white/70">
                            <Repeat className="h-4 w-4 shrink-0" />
                            Despesas fixas por mês
                        </p>
                        <p className="mt-2 text-3xl font-extrabold tracking-tight tabular-nums sm:text-4xl">
                            {formatBRL(expenseTotal)}
                        </p>
                        <p className="mt-1 text-xs text-white/60">
                            {activeExpenses.length} despesa{activeExpenses.length === 1 ? "" : "s"} fixa{activeExpenses.length === 1 ? "" : "s"} ativa{activeExpenses.length === 1 ? "" : "s"}
                            {pausedCount > 0 && ` · ${pausedCount} pausada${pausedCount === 1 ? "" : "s"}`}
                        </p>
                    </div>

                    <div className="relative mt-5 grid grid-cols-2 gap-2.5 sm:max-w-md sm:gap-3">
                        <div className="rounded-2xl border border-white/10 bg-white/10 px-3.5 py-3 backdrop-blur-sm">
                            <p className="text-[10.5px] font-semibold uppercase tracking-wide text-white/65">
                                Receitas fixas
                            </p>
                            <p className="mt-1 text-base font-bold tabular-nums sm:text-lg">{formatBRL(incomeTotal)}</p>
                        </div>
                        <div className="rounded-2xl border border-white/10 bg-white/10 px-3.5 py-3 backdrop-blur-sm">
                            <p className="text-[10.5px] font-semibold uppercase tracking-wide text-white/65">
                                Saldo fixo mensal
                            </p>
                            <p
                                className={`mt-1 text-base font-bold tabular-nums sm:text-lg ${fixedBalance < 0 ? "text-rose-200" : "text-emerald-200"}`}
                            >
                                {fixedBalance < 0 ? "−" : "+"}
                                {formatBRL(Math.abs(fixedBalance))}
                            </p>
                        </div>
                    </div>
                </section>
            )}

            <Collapsible icon={Plus} title="Adicionar conta fixa" defaultOpen={rules.length === 0}>
                <RecurringForm
                    accounts={accounts}
                    cards={cards}
                    categories={categories}
                    defaultMonth={`${year}-${String(month).padStart(2, "0")}`}
                />
            </Collapsible>

            {rules.length === 0 ? (
                <div className="animate-fade-up rounded-3xl border border-dashed border-emerald-300/70 bg-white/70 p-8 text-center backdrop-blur-sm dark:border-emerald-900/60 dark:bg-gray-900/70">
                    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-linear-to-br from-emerald-400 to-brand-600 text-white shadow-[0_14px_28px_-14px_rgba(5,150,105,0.8)]">
                        <Repeat className="h-7 w-7" />
                    </span>
                    <p className="mt-4 text-lg font-bold text-slate-900 dark:text-white">Nenhuma conta fixa ainda</p>
                    <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500 dark:text-gray-400">
                        Aluguel, internet, assinaturas, salário: cadastre uma vez só e deixe o app lembrar todo mês.
                    </p>
                </div>
            ) : (
                <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
                    <RuleSection title="Despesas fixas" rules={expenses} tone="expense" />
                    <RuleSection title="Receitas fixas" rules={incomes} tone="income" />
                </div>
            )}
        </div>
    );
}
