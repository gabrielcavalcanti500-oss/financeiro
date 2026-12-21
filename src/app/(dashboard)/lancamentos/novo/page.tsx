import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";
import { NewLaunchContent } from "@/components/transactions/new-launch-content";

export default function NovoLancamentoPage({
    searchParams,
}: {
    searchParams: Promise<{ tipo?: string }>;
}) {
    return (
        <div className="mx-auto max-w-2xl space-y-5">
            <header className="flex items-center gap-3">
                <Link
                    href="/lancamentos"
                    aria-label="Voltar para lançamentos"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/70 bg-white/90 text-slate-600 shadow-[0_10px_28px_-18px_rgba(6,78,59,0.45)] backdrop-blur transition hover:bg-white hover:text-emerald-700 active:scale-95 dark:border-gray-800 dark:bg-gray-900/90 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-emerald-400"
                >
                    <ArrowLeft className="h-5 w-5" />
                </Link>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-emerald-400 to-green-600 text-white shadow-[0_12px_25px_-12px_rgba(5,150,105,0.75)]">
                    <Plus className="h-5 w-5" strokeWidth={2.5} />
                </span>
                <div className="min-w-0">
                    <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
                        Novo lançamento
                    </h1>
                    <p className="text-xs text-slate-500 dark:text-gray-400 sm:text-sm">
                        Despesa, receita, transferência ou compra no cartão.
                    </p>
                </div>
            </header>

            <Suspense
                fallback={
                    <div className="h-[34rem] animate-pulse rounded-3xl border border-gray-200/60 bg-white/70 dark:border-gray-800 dark:bg-gray-900" />
                }
            >
                <NewLaunchContent searchParams={searchParams} />
            </Suspense>
        </div>
    );
}
