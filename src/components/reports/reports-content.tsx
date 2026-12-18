import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  currentYearMonth,
  monthRange,
  shiftMonth,
  shortMonthLabel,
} from "@/lib/finance/dates";
import type { DonutItem } from "@/components/charts/expenses-donut";
import type { MonthlyPoint } from "@/components/charts/monthly-bars";
import { AnnualReport, type YearRow } from "./annual-report";
import {
  MonthlyReport,
  type CategoryTotal,
  type TopExpense,
} from "./monthly-report";
import { ReportNav, type ReportKind } from "./report-nav";
import { MonthForecast } from "./month-forecast";

type SearchParams = Promise<{ tipo?: string; ano?: string; mes?: string }>;

const ERROR_BOX =
  "rounded-lg bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950 dark:text-red-300";

type CategoryRow = { category_name: string; category_color: string; total: number | string };

type YearReportRow = {
  ref_month: number;
  total_income: number | string;
  total_expense: number | string;
  ending_balance: number | string;
};

type EvolutionRow = {
  ref_year: number;
  ref_month: number;
  total_income: number | string;
  total_expense: number | string;
};

function mapYearRows(data: unknown): YearRow[] {
  return ((data ?? []) as YearReportRow[]).map((r) => ({
    month: r.ref_month,
    income: Number(r.total_income),
    expense: Number(r.total_expense),
    balance: Number(r.ending_balance),
  }));
}

export async function ReportsContent({ searchParams }: { searchParams: SearchParams }) {
  await connection();

  const params = await searchParams;
  const supabase = await createClient();

  const now = currentYearMonth();
  const kind: ReportKind = params.tipo === "anual" ? "anual" : "mensal";

  const ano = Number(params.ano);
  const mes = Number(params.mes);
  const yearValid = Number.isInteger(ano) && ano >= 2000 && ano <= 2100;
  const monthValid = Number.isInteger(mes) && mes >= 1 && mes <= 12;
  const year = yearValid ? ano : now.year;
  const month = yearValid && monthValid ? mes : now.month;

  if (kind === "anual") {
    const [yearRes, prevYearRes] = await Promise.all([
      supabase.rpc("yearly_report", { p_year: year }),
      supabase.rpc("yearly_report", { p_year: year - 1 }),
    ]);

    if (yearRes.error) {
      console.error("relatorio anual:", yearRes.error.code, yearRes.error.message);
      return (
        <div className="space-y-6">
          <ReportNav kind={kind} year={year} month={month} />
          <p className={ERROR_BOX}>Não foi possível carregar o relatório. Verifique se a migration foi aplicada.</p>
        </div>
      );
    }
    if (prevYearRes.error) {
      // A comparação com o ano anterior é um extra: se falhar, o relatório continua normal.
      console.error("relatorio anual anterior:", prevYearRes.error.code, prevYearRes.error.message);
    }

    const rows = mapYearRows(yearRes.data);
    const prevRows = prevYearRes.error ? [] : mapYearRows(prevYearRes.data);
    const lastMonthShown = year < now.year ? 12 : year === now.year ? now.month : 0;

    return (
      <div className="space-y-6">
        <ReportNav kind={kind} year={year} month={month} />
        <AnnualReport
          year={year}
          rows={rows}
          lastMonthShown={lastMonthShown}
          prevRows={prevRows}
        />
      </div>
    );
  }

  const prev = shiftMonth(year, month, -1);
  const { start, end } = monthRange(year, month);

  const [summaryRes, prevSummaryRes, expCatRes, incCatRes, evolutionRes, topRes] = await Promise.all([
    supabase.rpc("monthly_summary", { p_year: year, p_month: month }),
    supabase.rpc("monthly_summary", { p_year: prev.year, p_month: prev.month }),
    supabase.rpc("expenses_by_category", { p_year: year, p_month: month }),
    supabase.rpc("income_by_category", { p_year: year, p_month: month }),
    supabase.rpc("monthly_evolution", { p_year: year, p_month: month, p_months: 6 }),
    supabase
      .from("transactions")
      .select("id, description, amount, transaction_date, category:categories(name, color)")
      .eq("type", "expense")
      .eq("status", "paid")
      .gte("transaction_date", start)
      .lt("transaction_date", end)
      .order("amount", { ascending: false })
      .limit(5),
  ]);

  const failed =
    summaryRes.error ??
    prevSummaryRes.error ??
    expCatRes.error ??
    incCatRes.error ??
    evolutionRes.error ??
    topRes.error;
  if (failed) {
    console.error("relatorio mensal:", failed.code, failed.message);
    return (
      <div className="space-y-6">
        <ReportNav kind={kind} year={year} month={month} />
        <p className={ERROR_BOX}>Não foi possível carregar o relatório. Verifique se a migration foi aplicada.</p>
      </div>
    );
  }

  const summary = summaryRes.data?.[0];
  const prevSummary = prevSummaryRes.data?.[0];

  const expenseCategories: DonutItem[] = ((expCatRes.data ?? []) as CategoryRow[]).map((c) => ({
    name: c.category_name,
    value: Number(c.total),
    color: c.category_color,
  }));

  const incomeCategories: CategoryTotal[] = ((incCatRes.data ?? []) as CategoryRow[]).map((c) => ({
    name: c.category_name,
    value: Number(c.total),
    color: c.category_color,
  }));

  const evolution: MonthlyPoint[] = ((evolutionRes.data ?? []) as EvolutionRow[]).map((m) => ({
    label: shortMonthLabel(m.ref_year, m.ref_month),
    receitas: Number(m.total_income),
    despesas: Number(m.total_expense),
  }));

  const topExpenses: TopExpense[] = (
    (topRes.data ?? []) as unknown as {
      id: string;
      description: string;
      amount: number | string;
      transaction_date: string;
      category: { name: string; color: string } | null;
    }[]
  ).map((t) => ({
    id: t.id,
    description: t.description,
    amount: Number(t.amount),
    date: t.transaction_date,
    category: t.category?.name ?? "Sem categoria",
    color: t.category?.color ?? "#94a3b8",
  }));

  const selectedIndex = year * 12 + month;
  const currentIndex = now.year * 12 + now.month;
  const isFutureMonth = selectedIndex > currentIndex;
  const showForecast = selectedIndex >= currentIndex;

  const monthlyReport = (
    <MonthlyReport
      income={Number(summary?.total_income ?? 0)}
      expense={Number(summary?.total_expense ?? 0)}
      prevIncome={Number(prevSummary?.total_income ?? 0)}
      prevExpense={Number(prevSummary?.total_expense ?? 0)}
      expenseCategories={expenseCategories}
      incomeCategories={incomeCategories}
      topExpenses={topExpenses}
      evolution={evolution}
    />
  );

  const forecast = showForecast ? <MonthForecast year={year} month={month} /> : null;

  return (
    <div className="space-y-6">
      <ReportNav kind={kind} year={year} month={month} />
      {/* No mês atual o resultado real vem primeiro; em meses futuros a previsão é o destaque. */}
      {isFutureMonth && forecast}
      {monthlyReport}
      {!isFutureMonth && forecast}
    </div>
  );
}
