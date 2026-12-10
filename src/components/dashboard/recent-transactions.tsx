import Link from "next/link";
import { ArrowLeftRight, CreditCard } from "lucide-react";
import { categoryIcon } from "@/lib/finance/category-icons";
import { formatDateBR } from "@/lib/finance/dates";
import { formatBRL } from "@/lib/finance/money";
import { panelClass } from "@/lib/ui/form-styles";

export type RecentTx = {
  id: string;
  type: "income" | "expense" | "transfer" | "card_payment";
  description: string;
  amount: number | string;
  transaction_date: string;
  status: "paid" | "pending";
  category: { name: string; color: string } | null;
};

const NEUTRAL_BUBBLE = "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400";

const AMOUNT = {
  income: { color: "text-green-600 dark:text-green-400", sign: "+" },
  expense: { color: "text-red-600 dark:text-red-400", sign: "−" },
  transfer: { color: "text-gray-500", sign: "" },
  card_payment: { color: "text-gray-500", sign: "−" },
} as const;

function Bubble({ t }: { t: RecentTx }) {
  if (t.type === "transfer" || t.type === "card_payment") {
    const Icon = t.type === "transfer" ? ArrowLeftRight : CreditCard;
    return (
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${NEUTRAL_BUBBLE}`}>
        <Icon className="h-5 w-5" />
      </span>
    );
  }
  const Icon = categoryIcon(t.category?.name ?? "");
  const color = t.category?.color ?? "#94a3b8";
  return (
    <span
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
      style={{ backgroundColor: `${color}26`, color }}
    >
      <Icon className="h-5 w-5" />
    </span>
  );
}

export function RecentTransactions({ items }: { items: RecentTx[] }) {
  return (
    <section className={panelClass}>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Últimos lançamentos</h2>
        <Link href="/lancamentos" className="text-sm font-medium text-green-600 hover:underline">
          Ver todos
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-gray-300 p-6 text-center text-sm text-gray-500 dark:border-gray-700">
          Nenhum lançamento ainda.
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-gray-100 dark:divide-gray-800">
          {items.map((t) => {
            const a = AMOUNT[t.type];
            const showCategory = t.type === "income" || t.type === "expense";
            return (
              <li key={t.id} className="flex items-center gap-3 py-3">
                <Bubble t={t} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{t.description}</p>
                  <p className="truncate text-xs text-gray-500">
                    {formatDateBR(t.transaction_date)}
                    {showCategory && ` • ${t.category?.name ?? "Sem categoria"}`}
                    {t.status === "pending" && (
                      <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-amber-700 dark:bg-amber-950 dark:text-amber-400">
                        Pendente
                      </span>
                    )}
                  </p>
                </div>
                <span className={`shrink-0 font-semibold tabular-nums ${a.color}`}>
                  {a.sign}
                  {formatBRL(Number(t.amount))}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
} 