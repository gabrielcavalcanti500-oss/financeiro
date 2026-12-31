import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowDownRight, ArrowUpRight, ChartColumnIncreasing, MoonStar, Sun, Sunrise } from "@/components/ui/icons";
import { CategoryDonut, type DonutDatum } from "@/components/charts/category-donut";
import { MonthlyBars, type MonthlyPoint } from "@/components/charts/monthly-bars";
import {
  currentYearMonth,
  daysBetweenISO,
  invoiceDueISO,
  shortMonthLabel,
  todayISO,
} from "@/lib/finance/dates";
import { sumMoney, formatBRL } from "@/lib/finance/money";
import { createClient } from "@/lib/supabase/server";
import { panelClass } from "@/lib/ui/form-styles";
import { AccountsPanel, type AccountSummary } from "./accounts-panel";
import { type CardOverview } from "./cards-overview";
import { CardsCarousel } from "./cards-carousel";
import { HeroBalance } from "./hero-balance";
import { RecentTransactions, type RecentTx } from "./recent-transactions";
import { StatTile } from "./stat-tile";
import { UpcomingBills } from "./upcoming-bills";

type YearRow = { ref_month: number; ending_balance: number | string };

function balancesUpTo(rows: unknown, upToMonth: number): number[] {
  return ((rows ?? []) as YearRow[]).filter((r) => r.ref_month <= upToMonth).map((r) => Number(r.ending_balance));
}

export async function DashboardContent() {
  await connection();

  const supabase = await createClient();
  const { year, month } = currentYearMonth();
  const today = todayISO();

  const [
    balancesRes,
    summaryRes,
    categoriesRes,
    evolutionRes,
    recentRes,
    cardsRes,
    invoicesRes,
    yearRes,
    prevYearRes,
    profileRes,
  ] = await Promise.all([
    supabase
      .from("account_balances")
      .select("account_id, name, balance, type")
      .eq("is_archived", false)
      .order("name"),
    supabase.rpc("monthly_summary", { p_year: year, p_month: month }),
    supabase.rpc("expenses_by_category", { p_year: year, p_month: month }),
    supabase.rpc("monthly_evolution", { p_year: year, p_month: month, p_months: 6 }),
    supabase
      .from("transactions")
      .select("id, type, description, amount, transaction_date, status, category:categories(name, color)")
      .lte("transaction_date", today) // os agendados do futuro não ocupam o topo
      .order("transaction_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("card_summary")
      .select("card_id, name, credit_limit, closing_day, due_day, used, available")
      .order("name"),
    supabase.from("card_invoices").select("card_id, invoice_year, invoice_month, total, paid"),
    supabase.rpc("yearly_report", { p_year: year }),
    month < 6 ? supabase.rpc("yearly_report", { p_year: year - 1 }) : Promise.resolve(null),
    supabase.from("profiles").select("full_name").maybeSingle(),
  ]);

  const failed =
    balancesRes.error ??
    summaryRes.error ??
    categoriesRes.error ??
    evolutionRes.error ??
    recentRes.error ??
    cardsRes.error ??
    invoicesRes.error ??
    yearRes.error ??
    prevYearRes?.error;
  if (failed) {
    console.error("dashboard:", failed.code, failed.message);
    return (
      <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
        Não foi possível carregar os dados. Verifique se as migrations e permissões foram aplicadas.
      </p>
    );
  }

  const accounts: AccountSummary[] = (balancesRes.data ?? []).map(
    (a: { account_id: string; name: string; type: string; balance: number | string }) => ({
      id: a.account_id,
      name: a.name,
      type: a.type,
      balance: Number(a.balance),
    })
  );

  const summary = summaryRes.data?.[0];
  const totalBalance = sumMoney(accounts.map((a) => a.balance));
  const income = Number(summary?.total_income ?? 0);
  const expense = Number(summary?.total_expense ?? 0);
  const result = sumMoney([income, -expense]);

  const donutData: DonutDatum[] = (
    (categoriesRes.data ?? []) as { category_name: string; category_color: string; total: number | string }[]
  ).map((c) => ({ name: c.category_name, value: Number(c.total), color: c.category_color }));

  const evolution = (evolutionRes.data ?? []) as {
    ref_year: number;
    ref_month: number;
    total_income: number | string;
    total_expense: number | string;
  }[];

  const monthlyData: MonthlyPoint[] = evolution.map((m) => ({
    label: shortMonthLabel(m.ref_year, m.ref_month),
    receitas: Number(m.total_income),
    despesas: Number(m.total_expense),
  }));

  const incomeSeries = evolution.map((m) => Number(m.total_income));
  const expenseSeries = evolution.map((m) => Number(m.total_expense));
  const prevIncome = incomeSeries.length >= 2 ? incomeSeries[incomeSeries.length - 2] : 0;
  const prevExpense = expenseSeries.length >= 2 ? expenseSeries[expenseSeries.length - 2] : 0;

  // Linha de evolução do saldo: últimos 6 meses (pode atravessar a virada do ano).
  const balanceSeries = [...balancesUpTo(prevYearRes?.data, 12), ...balancesUpTo(yearRes.data, month)].slice(-6);

  const recent = (recentRes.data ?? []) as unknown as RecentTx[];

  // Cartões: limite usado e a próxima fatura a pagar de cada um.
  const invoices = (invoicesRes.data ?? []) as {
    card_id: string;
    invoice_year: number;
    invoice_month: number;
    total: number | string;
    paid: number | string;
  }[];

  const cardsOverview: CardOverview[] = (
    (cardsRes.data ?? []) as {
      card_id: string;
      name: string;
      credit_limit: number | string;
      closing_day: number;
      due_day: number;
      used: number | string;
      available: number | string;
    }[]
  ).map((c): CardOverview => {
    // Próxima a pagar = a fatura mais antiga que ainda tem valor restante.
    const next = invoices
      .filter((i) => i.card_id === c.card_id && Math.round((Number(i.total) - Number(i.paid)) * 100) > 0)
      .sort((a, b) => a.invoice_year - b.invoice_year || a.invoice_month - b.invoice_month)[0];

    const base = {
      cardId: c.card_id,
      name: c.name,
      creditLimit: Number(c.credit_limit),
      used: Number(c.used),
      available: Number(c.available),
    };
    if (!next) return { ...base, nextInvoice: null };

    const dueISO = invoiceDueISO(next.invoice_year, next.invoice_month, c.closing_day, c.due_day);
    return {
      ...base,
      nextInvoice: {
        year: next.invoice_year,
        month: next.invoice_month,
        remaining: sumMoney([Number(next.total), -Number(next.paid)]),
        dueISO,
        daysLeft: daysBetweenISO(today, dueISO),
      },
    };
  });

  // Saudação pelo horário de Brasília.
  const hour = Number(
    new Intl.DateTimeFormat("pt-BR", { hour: "numeric", hourCycle: "h23", timeZone: "America/Sao_Paulo" }).format(
      new Date()
    )
  );
  const greeting = hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";
  const GreetingIcon = hour < 12 ? Sunrise : hour < 18 ? Sun : MoonStar;
  const firstName = (profileRes.data?.full_name ?? "").trim().split(/\s+/)[0];

  return (
    <div className="space-y-6">
      <header className="animate-fade-up flex items-center gap-4 pb-1 md:pr-56">
        <span
          aria-hidden
          className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[1.35rem] bg-linear-to-br from-brand-500 via-brand-500 to-emerald-500 text-white shadow-[0_16px_32px_-14px_rgba(22,159,240,0.8)] ring-1 ring-white/50 sm:h-16 sm:w-16"
        >
          <span className="pointer-events-none absolute -right-3 -top-3 h-8 w-8 rounded-full bg-white/25 blur-md" />
          <GreetingIcon className="relative h-7 w-7 sm:h-8 sm:w-8" strokeWidth={1.9} />
        </span>
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-slate-900 dark:text-white sm:text-[2rem]">
            {greeting}
            {firstName ? `, ${firstName}` : ""}!
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-gray-400">
            Aqui está um resumo das suas finanças de hoje.
          </p>
        </div>
      </header>

      {/* Celular: coluna única, na ordem dos "order-*". PC: principal + lateral.
          Os wrappers "contents" deixam os blocos se misturarem no celular. */}
      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_23rem] lg:items-start lg:gap-5 xl:grid-cols-[minmax(0,1fr)_25rem] xl:gap-6">
        {/* Coluna principal */}
        <div className="contents min-w-0 lg:flex lg:flex-col lg:gap-5 xl:gap-6">
          <div className="order-1 min-w-0 lg:order-none">
            <HeroBalance balance={totalBalance} result={result} series={balanceSeries} />
          </div>

          <div className="order-2 grid min-w-0 grid-cols-2 gap-3 sm:gap-5 lg:order-none xl:gap-6">
            <StatTile
              title="Receitas do mês"
              value={formatBRL(income)}
              icon={ArrowUpRight}
              tone="income"
              series={incomeSeries}
              id="spark-income"
              current={income}
              previous={prevIncome}
              goodWhenUp
            />
            <StatTile
              title="Despesas do mês"
              value={formatBRL(expense)}
              icon={ArrowDownRight}
              tone="expense"
              series={expenseSeries}
              id="spark-expense"
              current={expense}
              previous={prevExpense}
              goodWhenUp={false}
            />
          </div>

          <div className="order-6 grid min-w-0 gap-5 lg:order-none xl:gap-6 min-[1640px]:grid-cols-2">
            <section className={`${panelClass} min-w-0 animate-fade-up`}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold">Despesas por categoria</h2>
                <span className="inline-flex shrink-0 items-center rounded-full border border-gray-200/80 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-sm dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300">
                  Este mês
                </span>
              </div>
              <div className="mt-4">
                {donutData.length === 0 ? (
                  <p className="py-10 text-center text-sm text-gray-500">Sem despesas pagas neste mês.</p>
                ) : (
                  <CategoryDonut data={donutData} />
                )}
              </div>
            </section>

            <section className={`${panelClass} min-w-0 animate-fade-up`}>
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-500/12 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                  <ChartColumnIncreasing className="h-[1.15rem] w-[1.15rem]" />
                </span>
                <h2 className="text-base font-semibold">
                  Receitas x despesas <span className="font-normal text-gray-500">(6 meses)</span>
                </h2>
              </div>
              <div className="mt-3">
                <MonthlyBars data={monthlyData} />
              </div>
            </section>
          </div>

          <div className="order-7 min-w-0 lg:order-none">
            <RecentTransactions items={recent} />
          </div>
        </div>

        {/* Lateral (no celular, entra no meio da pilha) */}
        <div className="contents min-w-0 lg:flex lg:flex-col lg:gap-5 xl:gap-6">
          <div className="order-3 min-w-0 lg:order-none">
            <CardsCarousel items={cardsOverview} />
          </div>

          <div className="order-4 min-w-0 lg:order-none">
            <Suspense fallback={null}>
              <UpcomingBills />
            </Suspense>
          </div>

          <div className="order-5 min-w-0 lg:order-none">
            <AccountsPanel accounts={accounts} />
          </div>
        </div>
      </div>
    </div>
  );
}
