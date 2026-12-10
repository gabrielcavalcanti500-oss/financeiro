import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { CategoryDonut, type DonutDatum } from "@/components/charts/category-donut";
import { MonthlyBars, type MonthlyPoint } from "@/components/charts/monthly-bars";
import {
  currentYearMonth,
  daysBetweenISO,
  invoiceDueISO,
  monthLabel,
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
  const firstName = (profileRes.data?.full_name ?? "").trim().split(/\s+/)[0];

  return (
    <div className="space-y-5">
      <header className="animate-fade-up pt-1">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          {greeting}
          {firstName ? `, ${firstName}` : ""}
        </h1>
        <p className="mt-0.5 text-sm text-gray-500">Aqui está o resumo de {monthLabel(year, month)}</p>
      </header>

      {/* Celular: coluna única, na ordem dos "order-*". PC: principal + lateral.
          Os wrappers "contents" deixam os blocos se misturarem no celular. */}
      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-6">
        {/* Coluna principal */}
        <div className="contents lg:flex lg:flex-col lg:gap-5">
          <div className="order-1 lg:order-0">
            <HeroBalance balance={totalBalance} result={result} series={balanceSeries} />
          </div>

          <div className="order-2 grid grid-cols-2 gap-3 sm:gap-5 lg:order-0">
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

          <div className="order-5 grid gap-5 lg:order-0 xl:grid-cols-2">
            <section className={`${panelClass} animate-fade-up`}>
              <h2 className="font-semibold">Despesas por categoria</h2>
              <div className="mt-3">
                {donutData.length === 0 ? (
                  <p className="py-10 text-center text-sm text-gray-500">Sem despesas pagas neste mês.</p>
                ) : (
                  <CategoryDonut data={donutData} />
                )}
              </div>
            </section>

            <section className={`${panelClass} animate-fade-up`}>
              <h2 className="font-semibold">Receitas x despesas</h2>
              <p className="text-xs text-gray-500">Últimos 6 meses</p>
              <div className="mt-3">
                <MonthlyBars data={monthlyData} />
              </div>
            </section>
          </div>

          <div className="order-6 lg:order-0">
            <RecentTransactions items={recent} />
          </div>
        </div>

        {/* Lateral (no celular, entra no meio da pilha) */}
        <div className="contents lg:flex lg:flex-col lg:gap-5">
          <div className="order-3 lg:order-0">
            <CardsCarousel items={cardsOverview} />
          </div>

          <div className="order-4 lg:order-0">
            <Suspense fallback={null}>
              <UpcomingBills />
            </Suspense>
          </div>

          <div className="order-7 lg:order-0">
            <AccountsPanel accounts={accounts} />
          </div>
        </div>
      </div>
    </div>
  );
}