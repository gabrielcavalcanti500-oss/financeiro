import Link from "next/link";
import { connection } from "next/server";
import { CalendarClock, Plus, Search } from "lucide-react";
import { Collapsible } from "@/components/ui/collapsible";
import { currentYearMonth, monthRange, todayISO } from "@/lib/finance/dates";
import { formatBRL, sumMoney } from "@/lib/finance/money";
import { createClient } from "@/lib/supabase/server";
import { LedgerHeader } from "./ledger-header";
import { MonthStrip } from "./month-strip";
import { TxList } from "./tx-list";
import type { TxRow } from "./tx-model";

type SearchParams = Promise<{ ano?: string; mes?: string; tipo?: string; q?: string }>;

type Filter = "todos" | "receitas" | "despesas" | "cartao";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "todos", label: "Todos" },
  { value: "receitas", label: "Receitas" },
  { value: "despesas", label: "Despesas" },
  { value: "cartao", label: "Cartão" },
];

function normalize(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function matchesFilter(t: TxRow, filter: Filter) {
  if (filter === "receitas") return t.type === "income";
  if (filter === "despesas") return t.type === "expense";
  if (filter === "cartao") return t.card_id !== null;
  return true;
}

export async function TransactionsContent({ searchParams }: { searchParams: SearchParams }) {
  await connection();

  const params = await searchParams;
  const supabase = await createClient();

  const now = currentYearMonth();
  const ano = Number(params.ano);
  const mes = Number(params.mes);
  const valid =
    Number.isInteger(ano) && ano >= 2000 && ano <= 2100 && Number.isInteger(mes) && mes >= 1 && mes <= 12;
  const year = valid ? ano : now.year;
  const month = valid ? mes : now.month;
  const { start, end } = monthRange(year, month);

  const filter: Filter = FILTERS.some((f) => f.value === params.tipo) ? (params.tipo as Filter) : "todos";
  const q = (params.q ?? "").trim().slice(0, 60);

  const [txRes, summaryRes] = await Promise.all([
    supabase
      .from("transactions")
      .select(
        "id, type, description, amount, transaction_date, status, card_id, purchase_group_id, " +
        "installment_number, installments_count, " +
        "account:financial_accounts!transactions_account_id_fkey(name, type), " +
        "transfer_account:financial_accounts!transactions_transfer_account_id_fkey(name, type), " +
        "category:categories(name, color), card:credit_cards(name)"
      )
      .gte("transaction_date", start)
      .lt("transaction_date", end)
      .order("transaction_date", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase.rpc("monthly_summary", { p_year: year, p_month: month }),
  ]);

  if (txRes.error) {
    console.error("lancamentos:", txRes.error.code, txRes.error.message);
    return (
      <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
        Não foi possível carregar os lançamentos.
      </p>
    );
  }

  const all = (txRes.data ?? []) as unknown as TxRow[];
  const summary = summaryRes.data?.[0];
  const income = Number(summary?.total_income ?? 0);
  const expense = Number(summary?.total_expense ?? 0);
  const result = sumMoney([income, -expense]);

  const needle = normalize(q);
  const filtered = all.filter((t) => {
    if (!matchesFilter(t, filter)) return false;
    if (!needle) return true;
    const haystack = normalize(
      [t.description, t.category?.name, t.account?.name, t.card?.name].filter(Boolean).join(" ")
    );
    return haystack.includes(needle);
  });

  const today = todayISO();
  const isCurrentMonth = year === now.year && month === now.month;

  // No mês atual, o que tem data depois de hoje vai para o bloco "Agendados".
  const past = isCurrentMonth ? filtered.filter((t) => t.transaction_date <= today) : filtered;
  const upcoming = isCurrentMonth
    ? filtered
      .filter((t) => t.transaction_date > today)
      .sort((a, b) => (a.transaction_date < b.transaction_date ? -1 : a.transaction_date > b.transaction_date ? 1 : 0))
    : [];
  const upcomingExpense = sumMoney(upcoming.filter((t) => t.type === "expense").map((t) => Number(t.amount)));

  const suffix = `${filter !== "todos" ? `&tipo=${filter}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}`;
  const filterHref = (value: Filter) =>
    `/lancamentos?ano=${year}&mes=${month}${value !== "todos" ? `&tipo=${value}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""
    }`;

  return (
    <div className="space-y-5">
      <MonthStrip year={year} month={month} current={now} suffix={suffix} />

      <LedgerHeader income={income} expense={expense} result={result} count={all.length} />

      {/* Busca e filtros */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 scrollbar-none md:-mx-8 md:px-8 lg:mx-0 lg:px-0">
          {FILTERS.map((f) => (
            <Link
              key={f.value}
              href={filterHref(f.value)}
              aria-current={filter === f.value ? "true" : undefined}
              className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition ${filter === f.value
                ? "border-gray-900 bg-gray-900 text-white dark:border-gray-100 dark:bg-gray-100 dark:text-gray-900"
                : "border-gray-200 bg-white text-gray-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
                }`}
            >
              {f.label}
            </Link>
          ))}
        </div>

        <form action="/lancamentos" method="get" className="relative lg:w-80">
          <input type="hidden" name="ano" value={year} />
          <input type="hidden" name="mes" value={month} />
          {filter !== "todos" && <input type="hidden" name="tipo" value={filter} />}
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            name="q"
            defaultValue={q}
            placeholder="Buscar por descrição, categoria ou conta"
            className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-600/20 dark:border-gray-800 dark:bg-gray-900"
          />
        </form>
      </div>

      {/* Agendados (depois de hoje, no mês atual): recolhido para não empurrar a lista */}
      {upcoming.length > 0 && (
        <Collapsible icon={CalendarClock} title={`Agendados (${upcoming.length})`}>
          <p className="mb-4 text-xs text-gray-500">
            Lançamentos com data depois de hoje neste mês
            {upcomingExpense > 0 && <> · despesas {formatBRL(upcomingExpense)}</>}
          </p>
          <TxList items={upcoming} today={today} />
        </Collapsible>
      )}

      {/* Extrato */}
      {past.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-gray-300 p-8 text-center dark:border-gray-700">
          <p className="text-sm text-gray-500">
            {all.length === 0
              ? "Nenhum lançamento neste mês."
              : upcoming.length > 0
                ? "Nada lançado até hoje com esses filtros."
                : "Nada encontrado com esses filtros."}
          </p>
          {all.length === 0 && (
            <Link
              href="/lancamentos/novo"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-green-700"
            >
              <Plus className="h-4 w-4" />
              Novo lançamento
            </Link>
          )}
        </div>
      ) : (
        <TxList items={past} today={today} />
      )}
    </div>
  );
}