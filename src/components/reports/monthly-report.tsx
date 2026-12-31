import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronRight,
  TrendingDown,
  TrendingUp,
} from "@/components/ui/icons";
import { ExpensesDonut, type DonutItem } from "@/components/charts/expenses-donut";
import { MonthlyBars, type MonthlyPoint } from "@/components/charts/monthly-bars";
import { SummaryCard } from "@/components/dashboard/summary-card";
import { categoryIcon } from "@/lib/finance/category-icons";
import { formatDateBR } from "@/lib/finance/dates";
import { formatBRL, percentChange, sumMoney } from "@/lib/finance/money";
import { panelClass } from "@/lib/ui/form-styles";
import { ReportHero } from "./report-hero";
import { Variation } from "./report-variation";

export type CategoryTotal = { name: string; color: string; value: number };
export type TopExpense = {
  id: string;
  description: string;
  amount: number;
  date: string;
  category: string;
  color: string;
};

type Props = {
  income: number;
  expense: number;
  prevIncome: number;
  prevExpense: number;
  expenseCategories: DonutItem[];
  incomeCategories: CategoryTotal[];
  topExpenses: TopExpense[];
  evolution: MonthlyPoint[];
};

function HeroDelta({ current, previous }: { current: number; previous: number }) {
  const change = percentChange(current, previous);
  if (change === null) {
    return (
      <span className="inline-flex items-center rounded-full bg-black/15 px-3 py-1.5 text-xs font-medium text-white/85">
        Sem comparação com o mês anterior
      </span>
    );
  }
  if (Math.round(change) === 0) {
    return (
      <span className="inline-flex items-center rounded-full bg-black/15 px-3 py-1.5 text-xs font-medium text-white/85">
        Igual ao mês anterior
      </span>
    );
  }
  const up = change > 0;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${up
        ? "bg-white/20 text-white"
        : "bg-black/25 text-white"
        }`}
    >
      <Icon className="h-3.5 w-3.5" />
      <span className="tabular-nums">
        {up ? "+" : "−"}
        {Math.abs(change).toFixed(0)}%
      </span>
      <span className="font-medium opacity-80">vs mês anterior</span>
    </span>
  );
}

export function MonthlyReport({
  income,
  expense,
  prevIncome,
  prevExpense,
  expenseCategories,
  incomeCategories,
  topExpenses,
  evolution,
}: Props) {
  const result = sumMoney([income, -expense]);
  const prevResult = sumMoney([prevIncome, -prevExpense]);
  const incomeTotalCents = incomeCategories.reduce((acc, c) => acc + Math.round(c.value * 100), 0);
  const positive = result >= 0;
  const savingsRate = income > 0 ? (result / income) * 100 : null;
  const largestCategory = expenseCategories[0];
  const hasEvolution = evolution.some((p) => p.receitas > 0 || p.despesas > 0);

  return (
    <div className="space-y-5">
      <ReportHero
        label="Resultado do mês"
        value={formatBRL(result)}
        positive={positive}
        badge={<HeroDelta current={result} previous={prevResult} />}
        footer={
          <div className="grid grid-cols-2 gap-4">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-white/60">
                Taxa de poupança
              </p>
              <p className={`mt-1 text-sm font-semibold tabular-nums ${savingsRate !== null && savingsRate < 0 ? "text-amber-200" : ""}`}>
                {savingsRate !== null ? `${savingsRate.toFixed(0)}%` : "—"}
              </p>
              <p className="truncate text-xs text-white/70">
                {savingsRate === null
                  ? "Sem receitas no mês"
                  : savingsRate < 0
                    ? "gastou mais do que recebeu"
                    : "das receitas ficou no mês"}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-white/60">
                Maior categoria
              </p>
              <p className="mt-1 truncate text-sm font-semibold" title={largestCategory?.name}>
                {largestCategory ? largestCategory.name : "—"}
              </p>
              <p className="truncate text-xs text-white/70">
                {largestCategory ? formatBRL(largestCategory.value) : "Sem despesas pagas"}
              </p>
            </div>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-5">
        <SummaryCard
          title="Receitas"
          value={formatBRL(income)}
          icon={ArrowUpRight}
          tone="income"
          footer={<Variation current={income} previous={prevIncome} goodWhenUp />}
        />
        <SummaryCard
          title="Despesas"
          value={formatBRL(expense)}
          icon={ArrowDownRight}
          tone="expense"
          footer={<Variation current={expense} previous={prevExpense} goodWhenUp={false} />}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={`${panelClass} animate-fade-up`}>
          <h2 className="font-semibold">Despesas por categoria</h2>
          <p className="text-xs text-gray-500">Onde seu dinheiro foi gasto</p>
          <div className="mt-3">
            {expenseCategories.length === 0 ? (
              <p className="py-10 text-center text-sm text-gray-500">Sem despesas pagas neste mês.</p>
            ) : (
              <ExpensesDonut data={expenseCategories} />
            )}
          </div>
        </section>

        <section className={`${panelClass} animate-fade-up`}>
          <h2 className="font-semibold">Receitas por categoria</h2>
          <p className="text-xs text-gray-500">De onde veio seu dinheiro</p>
          {incomeCategories.length === 0 ? (
            <p className="py-10 text-center text-sm text-gray-500">Sem receitas pagas neste mês.</p>
          ) : (
            <ul className="mt-4 space-y-4">
              {incomeCategories.map((c) => {
                const percent =
                  incomeTotalCents > 0 ? (Math.round(c.value * 100) / incomeTotalCents) * 100 : 0;
                const Icon = categoryIcon(c.name);
                return (
                  <li key={c.name}>
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                        style={{ backgroundColor: `${c.color}26`, color: c.color }}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">{c.name}</span>
                      <span className="shrink-0 text-sm tabular-nums text-gray-500">
                        {formatBRL(c.value)} · {percent.toFixed(0)}%
                      </span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${percent}%`, backgroundColor: c.color }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={`${panelClass} animate-fade-up`}>
          <h2 className="font-semibold">Evolução dos últimos 6 meses</h2>
          <p className="text-xs text-gray-500">Receitas x despesas pagas</p>
          <div className="mt-3">
            {hasEvolution ? (
              <MonthlyBars data={evolution} />
            ) : (
              <p className="py-20 text-center text-sm text-gray-500">
                Sem movimentação paga nos últimos 6 meses.
              </p>
            )}
          </div>
        </section>

        <section className={`${panelClass} animate-fade-up overflow-hidden`}>
          <h2 className="font-semibold">Maiores despesas do mês</h2>
          <p className="text-xs text-gray-500">As 5 maiores saídas pagas</p>
          {topExpenses.length === 0 ? (
            <p className="py-16 text-center text-sm text-gray-500">Nenhuma despesa paga neste mês.</p>
          ) : (
            <ul className="-mx-4 mt-2 divide-y divide-gray-100 dark:divide-gray-800 sm:-mx-5">
              {topExpenses.map((t, index) => (
                <li key={t.id}>
                  <Link
                    href={`/lancamentos/${t.id}/editar`}
                    className="group flex items-center gap-3 px-4 py-3 transition hover:bg-gray-50 dark:hover:bg-gray-800/40 sm:px-5"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-sm font-bold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{t.description}</p>
                      <p className="truncate text-xs text-gray-500">
                        {formatDateBR(t.date)} •{" "}
                        <span
                          className="inline-block h-2 w-2 rounded-full align-middle"
                          style={{ backgroundColor: t.color }}
                        />{" "}
                        {t.category}
                      </p>
                    </div>
                    <span className="shrink-0 font-semibold tabular-nums text-red-600 dark:text-red-400">
                      {formatBRL(t.amount)}
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-gray-300 transition group-hover:text-gray-500 dark:text-gray-600 dark:group-hover:text-gray-400" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
