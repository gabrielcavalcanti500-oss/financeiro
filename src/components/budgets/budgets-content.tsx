import { connection } from "next/server";
import { PiggyBank } from "@/components/ui/icons";
import { currentYearMonth } from "@/lib/finance/dates";
import { formatBRL, sumMoney } from "@/lib/finance/money";
import { createClient } from "@/lib/supabase/server";
import { BudgetMonthNav } from "./budget-month-nav";
import { BudgetRow } from "./budget-row";
import { CopyBudgetsButton } from "./copy-budgets-button";

type SearchParams = Promise<{ ano?: string; mes?: string }>;

type Row = {
  category_id: string;
  category_name: string;
  category_color: string;
  budget_amount: number | string | null;
  spent: number | string;
};

export async function BudgetsContent({ searchParams }: { searchParams: SearchParams }) {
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

  const { data, error } = await supabase.rpc("budget_progress", { p_year: year, p_month: month });

  if (error) {
    console.error("orcamentos:", error.code, error.message);
    return (
      <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
        Não foi possível carregar os orçamentos. Verifique se a migration foi aplicada.
      </p>
    );
  }

  const rows = (data ?? []) as Row[];
  const totalBudget = sumMoney(rows.map((r) => Number(r.budget_amount ?? 0)));
  // Só soma o gasto das categorias que têm orçamento, para comparar de forma justa.
  const totalSpentBudgeted = sumMoney(
    rows.filter((r) => r.budget_amount !== null).map((r) => Number(r.spent))
  );

  const budgetCents = Math.round(totalBudget * 100);
  const spentCents = Math.round(totalSpentBudgeted * 100);
  const percent = budgetCents > 0 ? (spentCents / budgetCents) * 100 : 0;
  const exceeded = budgetCents > 0 && spentCents > budgetCents;
  const remaining = Math.abs(budgetCents - spentCents) / 100;
  const barColor = exceeded ? "bg-red-300" : percent >= 80 ? "bg-amber-300" : "bg-white";

  return (
    <div className="space-y-5">
      <BudgetMonthNav year={year} month={month} />

      {budgetCents > 0 ? (
        <section
          className={`relative overflow-hidden rounded-3xl p-5 text-white shadow-lg shadow-black/10 ${exceeded
            ? "bg-linear-to-br from-red-600 to-rose-700"
            : "bg-linear-to-br from-brand-600 via-brand-600 to-emerald-700 dark:from-brand-700 dark:via-brand-800 dark:to-gray-900"
            }`}
        >
          <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
          <div aria-hidden className="pointer-events-none absolute -bottom-16 right-12 h-40 w-40 rounded-full bg-white/5" />

          <p className="relative text-sm font-medium text-white/80">
            {exceeded ? "Orçamento estourado em" : "Ainda dá para gastar"}
          </p>
          <p className="relative mt-1 text-3xl font-bold tracking-tight tabular-nums">{formatBRL(remaining)}</p>

          <div className="relative mt-4 h-2.5 overflow-hidden rounded-full bg-white/20">
            <div className={`h-full rounded-full ${barColor}`} style={{ width: `${Math.min(percent, 100)}%` }} />
          </div>
          <div className="relative mt-2 flex justify-between text-xs text-white/80">
            <span>
              Gasto {formatBRL(totalSpentBudgeted)} ({percent.toFixed(0)}%)
            </span>
            <span>Orçado {formatBRL(totalBudget)}</span>
          </div>
        </section>
      ) : (
        <div className="rounded-3xl border border-dashed border-gray-300 p-6 text-center dark:border-gray-700">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-brand-700 dark:bg-brand-950 dark:text-brand-400">
            <PiggyBank className="h-6 w-6" />
          </span>
          <p className="mt-3 font-semibold">Nenhum limite definido neste mês</p>
          <p className="mt-1 text-sm text-gray-500">
            Digite um valor nas categorias abaixo, ou copie os limites do mês anterior.
          </p>
        </div>
      )}

      <CopyBudgetsButton year={year} month={month} />

      <p className="px-1 text-xs text-gray-500">
        Digite o limite de cada categoria e saia do campo (ou tecle Enter) para salvar. Deixe vazio para remover.
      </p>

      {rows.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-gray-300 p-6 text-center text-sm text-gray-500 dark:border-gray-700">
          Você ainda não tem categorias de despesa.
        </p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {rows.map((r) => (
            <BudgetRow
              // key inclui o mês: ao navegar, os campos são recriados com os valores certos
              key={`${r.category_id}-${year}-${month}`}
              categoryId={r.category_id}
              name={r.category_name}
              color={r.category_color}
              year={year}
              month={month}
              budget={r.budget_amount === null ? null : Number(r.budget_amount)}
              spent={Number(r.spent)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}