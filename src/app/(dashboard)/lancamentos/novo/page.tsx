import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, Plus } from "@/components/ui/icons";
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
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-brand-950/[0.06] bg-white/85 text-slate-600 shadow-[0_18px_40px_-28px_rgba(15,50,95,0.55)] backdrop-blur-xl transition hover:bg-white hover:text-brand-700 active:scale-95 dark:border-white/10 dark:bg-white/[0.04] dark:text-gray-300 dark:hover:bg-white/[0.08] dark:hover:text-brand-300"
                >
                    <ArrowLeft className="h-5 w-5" />
                </Link>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-brand-500 to-emerald-500 text-white shadow-[0_12px_25px_-12px_rgba(11,134,212,0.75)]">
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
                    <div className="h-[34rem] animate-pulse rounded-[1.75rem] border border-brand-950/[0.06] bg-white/70 dark:border-white/[0.07] dark:bg-gray-900/60" />
                }
            >
                <NewLaunchContent searchParams={searchParams} />
            </Suspense>
        </div>
    );
}
