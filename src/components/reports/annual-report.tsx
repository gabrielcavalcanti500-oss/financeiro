import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  TrendingDown,
  TrendingUp,
  Trophy,
} from "@/components/ui/icons";
import { MonthlyBars, type MonthlyPoint } from "@/components/charts/monthly-bars";
import { WealthArea, type WealthPoint } from "@/components/charts/wealth-area";
import { SummaryCard } from "@/components/dashboard/summary-card";
import { currentYearMonth, shortMonthLabel } from "@/lib/finance/dates";
import { formatBRL, percentChange, sumMoney } from "@/lib/finance/money";
import { panelClass } from "@/lib/ui/form-styles";
import { ReportHero } from "./report-hero";
import { Variation } from "./report-variation";

export type YearRow = { month: number; income: number; expense: number; balance: number };

export function AnnualReport({
  year,
  rows,
  lastMonthShown,
  prevRows = [],
}: {
  year: number;
  rows: YearRow[];
  /** Último mês com dados reais (12 para anos passados, o mês atual no ano corrente). */
  lastMonthShown: number;
  prevRows?: YearRow[];
}) {
  const now = currentYearMonth();
  const totalIncome = sumMoney(rows.map((r) => r.income));
  const totalExpense = sumMoney(rows.map((r) => r.expense));
  const result = sumMoney([totalIncome, -totalExpense]);
  const endingBalance = rows.find((r) => r.month === lastMonthShown)?.balance ?? 0;
  const positive = result >= 0;

  const activeRows = rows.filter((r) => r.month <= lastMonthShown);
  const monthsShown = activeRows.length;
  const hasYearMovement = rows.some((r) => r.income > 0 || r.expense > 0);
  const savingsRate = totalIncome > 0 ? (result / totalIncome) * 100 : null;
  const avgResult = monthsShown > 0 ? result / monthsShown : null;

  const prevIncome = sumMoney(prevRows.map((r) => r.income));
  const prevExpense = sumMoney(prevRows.map((r) => r.expense));
  const prevResult = sumMoney([prevIncome, -prevExpense]);
  const hasPrevData = prevRows.some((r) => r.income > 0 || r.expense > 0);
  const yearChange = hasPrevData ? percentChange(result, prevResult) : null;

  const monthResults = activeRows.map((r) => ({
    row: r,
    value: sumMoney([r.income, -r.expense]),
  }));
  const bestMonth =
    hasYearMovement && monthResults.length > 0
      ? monthResults.reduce((a, b) => (b.value > a.value ? b : a))
      : null;
  const topExpenseMonth =
    hasYearMovement && activeRows.length > 0
      ? activeRows.reduce((a, b) => (b.expense > a.expense ? b : a))
      : null;
  const positiveMonths = monthResults.filter((m) => m.value > 0).length;

  const bars: MonthlyPoint[] = rows.map((r) => ({
    label: shortMonthLabel(year, r.month),
    receitas: r.income,
    despesas: r.expense,
  }));

  // A linha do saldo para no último mês com dados (evita uma reta "inventada" no futuro).
  const wealth: WealthPoint[] = rows
    .filter((r) => r.month <= lastMonthShown)
    .map((r) => ({ label: shortMonthLabel(year, r.month), saldo: r.balance }));

  const highlights = [
    {
      icon: Trophy,
      bubble: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400",
      label: "Melhor mês",
      value: bestMonth ? shortMonthLabel(year, bestMonth.row.month) : "—",
      detail: bestMonth ? formatBRL(bestMonth.value) : "Sem dados no período",
    },
    {
      icon: ArrowDownRight,
      bubble: "bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-400",
      label: "Mês com mais gastos",
      value: topExpenseMonth ? shortMonthLabel(year, topExpenseMonth.month) : "—",
      detail: topExpenseMonth ? formatBRL(topExpenseMonth.expense) : "Sem despesas pagas",
    },
    {
      icon: TrendingUp,
      bubble: "bg-brand-100 text-brand-700 dark:bg-brand-950 dark:text-brand-400",
      label: "Média por mês",
      value: avgResult !== null ? formatBRL(avgResult) : "—",
      detail:
        monthsShown > 0
          ? `${positiveMonths} de ${monthsShown} ${monthsShown === 1 ? "mês" : "meses"} no azul`
          : "Sem dados no período",
    },
  ];

  return (
    <div className="space-y-5">
      <ReportHero
        label={`Resultado de ${year}`}
        value={formatBRL(result)}
        positive={positive}
        badge={
          hasPrevData ? (
            yearChange === null ? (
              <span className="inline-flex items-center rounded-full bg-black/15 px-3 py-1.5 text-xs font-medium text-white/85">
                Sem comparação com {year - 1}
              </span>
            ) : Math.round(yearChange) === 0 ? (
              <span className="inline-flex items-center rounded-full bg-black/15 px-3 py-1.5 text-xs font-medium text-white/85">
                Igual a {year - 1}
              </span>
            ) : (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${yearChange > 0
                  ? "bg-white/20 text-white"
                  : "bg-black/25 text-white"
                  }`}
              >
                {yearChange > 0 ? (
                  <TrendingUp className="h-3.5 w-3.5" />
                ) : (
                  <TrendingDown className="h-3.5 w-3.5" />
                )}
                <span className="tabular-nums">
                  {yearChange > 0 ? "+" : "−"}
                  {Math.abs(yearChange).toFixed(0)}%
                </span>
                <span className="font-medium opacity-80">vs {year - 1}</span>
              </span>
            )
          ) : undefined
        }
        footer={
          <div className="grid grid-cols-2 gap-4">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-white/60">
                Saldo em contas
              </p>
              <p className="mt-1 text-sm font-semibold tabular-nums">
                {lastMonthShown > 0 ? formatBRL(endingBalance) : "—"}
              </p>
              <p className="truncate text-xs text-white/70">
                {lastMonthShown > 0 ? "no fim do período" : "sem dados no período"}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-white/60">
                Taxa de poupança
              </p>
              <p className={`mt-1 text-sm font-semibold tabular-nums ${savingsRate !== null && savingsRate < 0 ? "text-amber-200" : ""}`}>
                {savingsRate !== null ? `${savingsRate.toFixed(0)}%` : "—"}
              </p>
              <p className="truncate text-xs text-white/70">
                {savingsRate === null
                  ? "Sem receitas no ano"
                  : savingsRate < 0
                    ? "gastou mais do que recebeu"
                    : "das receitas ficou no ano"}
              </p>
            </div>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-5">
        <SummaryCard
          title="Receitas no ano"
          value={formatBRL(totalIncome)}
          icon={ArrowUpRight}
          tone="income"
          footer={
            <>
              <p className="mt-1 text-xs text-gray-500">
                Média de {formatBRL(monthsShown > 0 ? totalIncome / monthsShown : 0)}/mês
              </p>
              {hasPrevData && (
                <Variation
                  current={totalIncome}
                  previous={prevIncome}
                  goodWhenUp
                  periodLabel="ano anterior"
                />
              )}
            </>
          }
        />
        <SummaryCard
          title="Despesas no ano"
          value={formatBRL(totalExpense)}
          icon={ArrowDownRight}
          tone="expense"
          footer={
            <>
              <p className="mt-1 text-xs text-gray-500">
                Média de {formatBRL(monthsShown > 0 ? totalExpense / monthsShown : 0)}/mês
              </p>
              {hasPrevData && (
                <Variation
                  current={totalExpense}
                  previous={prevExpense}
                  goodWhenUp={false}
                  periodLabel="ano anterior"
                />
              )}
            </>
          }
        />
      </div>

      <section className={`${panelClass} animate-fade-up`}>
        <div className="grid gap-4 sm:grid-cols-3">
          {highlights.map((h) => {
            const Icon = h.icon;
            return (
              <div key={h.label} className="flex items-start gap-3 sm:flex-col sm:gap-2">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${h.bubble}`}>
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs text-gray-500">{h.label}</p>
                  <p className="mt-0.5 truncate font-semibold capitalize tabular-nums">{h.value}</p>
                  <p className="truncate text-xs text-gray-500 tabular-nums">{h.detail}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={`${panelClass} animate-fade-up`}>
          <h2 className="font-semibold">Receitas x despesas por mês</h2>
          <p className="text-xs text-gray-500">Valores pagos ao longo de {year}</p>
          <div className="mt-3">
            {hasYearMovement ? (
              <MonthlyBars data={bars} />
            ) : (
              <p className="py-20 text-center text-sm text-gray-500">
                Sem movimentação paga neste ano.
              </p>
            )}
          </div>
        </section>

        <section className={`${panelClass} animate-fade-up`}>
          <h2 className="font-semibold">Evolução do saldo total</h2>
          <p className="text-xs text-gray-500">Saldo em contas no fim de cada mês</p>
          <div className="mt-3">
            {wealth.length > 0 ? (
              <WealthArea data={wealth} />
            ) : (
              <p className="py-20 text-center text-sm text-gray-500">Sem saldo registrado neste ano.</p>
            )}
          </div>
        </section>
      </div>

      <section className="animate-fade-up">
        <div className="px-1">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500">Mês a mês</h2>
          <p className="mt-0.5 text-xs text-gray-500">Toque no mês para abrir o relatório mensal</p>
        </div>
        <div className="mt-2 overflow-x-auto rounded-3xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <table className="w-full min-w-[34rem] text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs text-gray-500 dark:border-gray-800">
                <th className="p-3 font-medium">Mês</th>
                <th className="p-3 text-right font-medium">Receitas</th>
                <th className="p-3 text-right font-medium">Despesas</th>
                <th className="p-3 text-right font-medium">Resultado</th>
                <th className="p-3 text-right font-medium">Saldo final</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {rows.map((r) => {
                const monthResult = sumMoney([r.income, -r.expense]);
                const future = r.month > lastMonthShown;
                const isCurrent = year === now.year && r.month === now.month;
                return (
                  <tr
                    key={r.month}
                    className={`${future ? "text-gray-400" : ""} ${isCurrent ? "bg-brand-50/50 dark:bg-brand-950/20" : "transition hover:bg-gray-50 dark:hover:bg-gray-800/40"}`}
                  >
                    <td className="p-3">
                      <Link
                        href={`/relatorios?tipo=mensal&ano=${year}&mes=${r.month}`}
                        className="inline-flex items-center gap-1.5 font-medium capitalize text-inherit transition hover:text-brand-600 dark:hover:text-brand-400"
                      >
                        {shortMonthLabel(year, r.month)}
                        {isCurrent && (
                          <span className="rounded-full bg-brand-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-700 dark:bg-brand-950 dark:text-brand-400">
                            atual
                          </span>
                        )}
                      </Link>
                    </td>
                    <td className="p-3 text-right tabular-nums">{formatBRL(r.income)}</td>
                    <td className="p-3 text-right tabular-nums">{formatBRL(r.expense)}</td>
                    <td
                      className={`p-3 text-right font-medium tabular-nums ${future
                        ? ""
                        : monthResult < 0
                          ? "text-red-600 dark:text-red-400"
                          : monthResult > 0
                            ? "text-brand-600 dark:text-brand-400"
                            : "text-gray-500"
                        }`}
                    >
                      {formatBRL(monthResult)}
                    </td>
                    <td className="p-3 text-right tabular-nums">
                      {future ? "—" : formatBRL(r.balance)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t border-gray-100 bg-gray-50/70 font-semibold dark:border-gray-800 dark:bg-gray-800/30">
                <td className="p-3">Total do ano</td>
                <td className="p-3 text-right tabular-nums">{formatBRL(totalIncome)}</td>
                <td className="p-3 text-right tabular-nums">{formatBRL(totalExpense)}</td>
                <td
                  className={`p-3 text-right tabular-nums ${result < 0 ? "text-red-600 dark:text-red-400" : result > 0 ? "text-brand-600 dark:text-brand-400" : "text-gray-500"}`}
                >
                  {formatBRL(result)}
                </td>
                <td className="p-3 text-right tabular-nums">
                  {lastMonthShown > 0 ? formatBRL(endingBalance) : "—"}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
}
