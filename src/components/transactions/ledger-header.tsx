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
        <section
            className="animate-fade-up relative overflow-hidden rounded-[2rem] p-5 text-white shadow-[0_30px_65px_-30px_rgba(12,22,42,0.75)] ring-1 ring-white/10 sm:p-6"
            style={{ backgroundImage: "linear-gradient(130deg, #111d35 0%, #162b4d 48%, #0b4f5c 100%)" }}
        >
            {/* Ondas de luz azul e verde como no ícone */}
            <div
                aria-hidden
                className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[#169ff0]/35 blur-3xl"
            />
            <div
                aria-hidden
                className="pointer-events-none absolute -bottom-28 left-1/4 h-56 w-56 rounded-full bg-[#10c47c]/25 blur-3xl"
            />

            <div className="relative">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-sky-100/70">
                        Resultado do mês
                    </p>
                    <span className="shrink-0 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-sky-100/85 backdrop-blur">
                        {count} {count === 1 ? "lançamento" : "lançamentos"}
                    </span>
                </div>

                <p
                    className={`mt-1 truncate text-[1.8rem] font-extrabold tracking-tight tabular-nums sm:text-[2.15rem] ${
                        result < 0 ? "text-rose-200" : "text-white"
                    }`}
                    title={formatBRL(result)}
                >
                    {formatBRL(result)}
                </p>

                {/* Barra que divide entradas e saídas */}
                <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-white/12">
                    {total > 0 && (
                        <>
                            <div
                                className="h-full bg-linear-to-r from-[#7cc9ff] to-[#27cd8a]"
                                style={{ width: `${incomePct}%` }}
                            />
                            <div
                                className="h-full bg-linear-to-r from-rose-400 to-rose-500"
                                style={{ width: `${100 - incomePct}%` }}
                            />
                        </>
                    )}
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <div className="min-w-0 rounded-2xl border border-white/10 bg-white/[0.06] px-3 py-2.5 backdrop-blur sm:px-4 sm:py-3">
                        <p className="flex items-center gap-2 text-xs font-semibold text-sky-100/75">
                            <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-300" />
                            Receitas
                        </p>
                        <p
                            className="mt-1 truncate text-[15px] font-bold tabular-nums text-white sm:text-lg"
                            title={formatBRL(income)}
                        >
                            {formatBRL(income)}
                        </p>
                    </div>
                    <div className="min-w-0 rounded-2xl border border-white/10 bg-white/[0.06] px-3 py-2.5 backdrop-blur sm:px-4 sm:py-3">
                        <p className="flex items-center gap-2 text-xs font-semibold text-sky-100/75">
                            <span className="h-2 w-2 shrink-0 rounded-full bg-rose-400" />
                            Despesas
                        </p>
                        <p
                            className="mt-1 truncate text-[15px] font-bold tabular-nums text-white sm:text-lg"
                            title={formatBRL(expense)}
                        >
                            {formatBRL(expense)}
                        </p>
                    </div>
                </div>
            </div>
        </section>
    );
}
