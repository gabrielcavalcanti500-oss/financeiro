import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { ExpensesDonut, type DonutItem } from "@/components/charts/expenses-donut";
import { SummaryCard } from "@/components/dashboard/summary-card";
import { categoryIcon } from "@/lib/finance/category-icons";
import { formatDateBR } from "@/lib/finance/dates";
import { formatBRL, percentChange, sumMoney } from "@/lib/finance/money";
import { panelClass } from "@/lib/ui/form-styles";

export type CategoryTotal = { name: string; color: string; value: number };
export type TopExpense = {
  id: string;
  description: string;
  amount: number;
  date: string;
  category: string;
};

type Props = {
  income: number;
  expense: number;
  prevIncome: number;
  prevExpense: number;
  expenseCategories: DonutItem[];
  incomeCategories: CategoryTotal[];
  topExpenses: TopExpense[];
};

function Variation({
  current,
  previous,
  goodWhenUp,
  onDark = false,
}: {
  current: number;
  previous: number;
  goodWhenUp: boolean;
  onDark?: boolean;
}) {
  const muted = onDark ? "text-white/70" : "text-gray-500";
  const change = percentChange(current, previous);
  if (change === null) {
    return <p className={`mt-1 text-xs ${muted}`}>Sem comparação com o mês anterior</p>;
  }
  if (Math.round(change) === 0) {
    return <p className={`mt-1 text-xs ${muted}`}>Igual ao mês anterior</p>;
  }
  const up = change > 0;
  const good = up === goodWhenUp;
  const color = onDark ? "text-white" : good ? "text-green-600" : "text-red-600";
  return (
    <p className={`mt-1 text-xs font-medium ${color}`}>
      {up ? "▲" : "▼"} {Math.abs(change).toFixed(0)}% vs mês anterior
    </p>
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
}: Props) {
  const result = sumMoney([income, -expense]);
  const prevResult = sumMoney([prevIncome, -prevExpense]);
  const incomeTotalCents = incomeCategories.reduce((acc, c) => acc + Math.round(c.value * 100), 0);
  const positive = result >= 0;

  return (
    <div className="space-y-5">
      <section
        className={`relative overflow-hidden rounded-3xl p-5 text-white shadow-lg shadow-black/10 ${positive
          ? "bg-linear-to-br from-green-600 via-green-600 to-emerald-700 dark:from-green-700 dark:via-green-800 dark:to-gray-900"
          : "bg-linear-to-br from-red-600 to-rose-700"
          }`}
      >
        <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
        <div aria-hidden className="pointer-events-none absolute -bottom-16 right-12 h-40 w-40 rounded-full bg-white/5" />
        <p className="relative text-sm font-medium text-white/80">Resultado do mês</p>
        <p className="relative mt-1 text-3xl font-bold tracking-tight tabular-nums">{formatBRL(result)}</p>
        <div className="relative">
          <Variation current={result} previous={prevResult} goodWhenUp onDark />
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:gap-4">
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
        <section className={panelClass}>
          <h2 className="font-semibold">Despesas por categoria</h2>
          <div className="mt-3">
            {expenseCategories.length === 0 ? (
              <p className="py-10 text-center text-sm text-gray-500">Sem despesas pagas neste mês.</p>
            ) : (
              <ExpensesDonut data={expenseCategories} />
            )}
          </div>
        </section>

        <section className={panelClass}>
          <h2 className="font-semibold">Receitas por categoria</h2>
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

      <section>
        <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-gray-500">Maiores despesas do mês</h2>
        {topExpenses.length === 0 ? (
          <p className="mt-2 rounded-3xl border border-dashed border-gray-300 p-6 text-center text-sm text-gray-500 dark:border-gray-700">
            Nenhuma despesa paga neste mês.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-gray-100 overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-900">
            {topExpenses.map((t, index) => (
              <li key={t.id} className="flex items-center gap-3 p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-sm font-bold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{t.description}</p>
                  <p className="truncate text-xs text-gray-500">
                    {formatDateBR(t.date)} • {t.category}
                  </p>
                </div>
                <span className="shrink-0 font-semibold tabular-nums text-red-600 dark:text-red-400">
                  {formatBRL(t.amount)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}