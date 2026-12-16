import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { MonthlyBars, type MonthlyPoint } from "@/components/charts/monthly-bars";
import { WealthArea, type WealthPoint } from "@/components/charts/wealth-area";
import { SummaryCard } from "@/components/dashboard/summary-card";
import { shortMonthLabel } from "@/lib/finance/dates";
import { formatBRL, sumMoney } from "@/lib/finance/money";
import { panelClass } from "@/lib/ui/form-styles";

export type YearRow = { month: number; income: number; expense: number; balance: number };

export function AnnualReport({
  year,
  rows,
  lastMonthShown,
}: {
  year: number;
  rows: YearRow[];
  /** Último mês com dados reais (12 para anos passados, o mês atual no ano corrente). */
  lastMonthShown: number;
}) {
  const totalIncome = sumMoney(rows.map((r) => r.income));
  const totalExpense = sumMoney(rows.map((r) => r.expense));
  const result = sumMoney([totalIncome, -totalExpense]);
  const endingBalance = rows.find((r) => r.month === lastMonthShown)?.balance ?? 0;
  const positive = result >= 0;

  const bars: MonthlyPoint[] = rows.map((r) => ({
    label: shortMonthLabel(year, r.month),
    receitas: r.income,
    despesas: r.expense,
  }));

  // A linha do saldo para no último mês com dados (evita uma reta "inventada" no futuro).
  const wealth: WealthPoint[] = rows
    .filter((r) => r.month <= lastMonthShown)
    .map((r) => ({ label: shortMonthLabel(year, r.month), saldo: r.balance }));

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
        <p className="relative text-sm font-medium text-white/80">Resultado de {year}</p>
        <p className="relative mt-1 text-3xl font-bold tracking-tight tabular-nums">{formatBRL(result)}</p>
        <p className="relative mt-3 inline-block rounded-full bg-black/15 px-3 py-1.5 text-xs font-medium">
          Saldo total no fim do período {formatBRL(endingBalance)}
        </p>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <SummaryCard title="Receitas no ano" value={formatBRL(totalIncome)} icon={ArrowUpRight} tone="income" />
        <SummaryCard title="Despesas no ano" value={formatBRL(totalExpense)} icon={ArrowDownRight} tone="expense" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={panelClass}>
          <h2 className="font-semibold">Receitas x despesas por mês</h2>
          <div className="mt-3">
            <MonthlyBars data={bars} />
          </div>
        </section>

        <section className={panelClass}>
          <h2 className="font-semibold">Evolução do saldo total</h2>
          <div className="mt-3">
            <WealthArea data={wealth} />
          </div>
        </section>
      </div>

      <section>
        <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-gray-500">Mês a mês</h2>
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
                return (
                  <tr key={r.month} className={future ? "text-gray-400" : ""}>
                    <td className="p-3 font-medium capitalize">{shortMonthLabel(year, r.month)}</td>
                    <td className="p-3 text-right tabular-nums">{formatBRL(r.income)}</td>
                    <td className="p-3 text-right tabular-nums">{formatBRL(r.expense)}</td>
                    <td
                      className={`p-3 text-right font-medium tabular-nums ${future ? "" : monthResult < 0 ? "text-red-600" : "text-green-600"
                        }`}
                    >
                      {formatBRL(monthResult)}
                    </td>
                    <td className="p-3 text-right tabular-nums">{future ? "—" : formatBRL(r.balance)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}