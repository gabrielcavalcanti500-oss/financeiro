import { formatBRL } from "@/lib/finance/money";

export function LedgerHeader({
    income,
    expense,
    result,
    count,
}: {
    income: number;
    expense: number;
    result: number;
    count: number;
}) {
    const incomeCents = Math.round(income * 100);
    const expenseCents = Math.round(expense * 100);
    const total = incomeCents + expenseCents;
    const incomePct = total > 0 ? (incomeCents / total) * 100 : 0;

    return (
        <section className="animate-fade-up rounded-3xl border border-gray-200/80 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-end justify-between gap-4">
                <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Resultado do mês</p>
                    <p
                        className={`mt-1 truncate text-3xl font-bold tracking-tight tabular-nums ${result < 0 ? "text-red-600 dark:text-red-400" : ""
                            }`}
                    >
                        {formatBRL(result)}
                    </p>
                </div>
                <p className="shrink-0 pb-1 text-xs text-gray-500">
                    {count} {count === 1 ? "lançamento" : "lançamentos"}
                </p>
            </div>

            {/* Barra que divide entradas e saídas */}
            <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                {total > 0 && (
                    <>
                        <div className="h-full bg-green-500" style={{ width: `${incomePct}%` }} />
                        <div className="h-full bg-red-500" style={{ width: `${100 - incomePct}%` }} />
                    </>
                )}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <p className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-green-500" />
                    <span className="text-gray-500">Receitas</span>
                    <span className="ml-auto font-semibold tabular-nums text-green-600 dark:text-green-400">
                        {formatBRL(income)}
                    </span>
                </p>
                <p className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-red-500" />
                    <span className="text-gray-500">Despesas</span>
                    <span className="ml-auto font-semibold tabular-nums text-red-600 dark:text-red-400">
                        {formatBRL(expense)}
                    </span>
                </p>
            </div>
        </section>
    );
}