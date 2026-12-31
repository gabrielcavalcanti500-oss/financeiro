import { Suspense } from "react";
import Link from "next/link";
import { FileUp, Plus } from "@/components/ui/icons";
import { TransactionsContent } from "@/components/transactions/transactions-content";

export default function LancamentosPage({
  searchParams,
}: {
  searchParams: Promise<{ ano?: string; mes?: string; tipo?: string; q?: string }>;
}) {
  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-600 dark:text-brand-400">
            Extrato
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight sm:text-3xl">Lançamentos</h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-gray-400">
            Acompanhe, filtre e organize as movimentações do mês.
          </p>
        </div>
        <div className="grid w-full grid-cols-2 items-center gap-2 sm:flex sm:w-auto sm:flex-wrap">
          <Link
            href="/importar"
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-brand-950/[0.06] bg-white/85 px-2 py-2.5 text-xs font-semibold leading-none text-slate-600 shadow-[0_18px_40px_-28px_rgba(15,50,95,0.55)] backdrop-blur-xl transition hover:bg-white hover:text-brand-700 active:scale-95 min-[380px]:text-[13px] sm:gap-2 sm:px-4 sm:text-sm dark:border-white/10 dark:bg-white/[0.04] dark:text-gray-300 dark:hover:bg-white/[0.08] dark:hover:text-brand-300"
          >
            <FileUp className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
            Importar extrato
          </Link>
          <Link
            href="/lancamentos/novo"
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-linear-to-r from-brand-600 to-emerald-600 px-2 py-2.5 text-xs font-bold leading-none text-white shadow-[0_14px_28px_-14px_rgba(11,134,212,0.85)] transition hover:brightness-105 active:scale-95 min-[380px]:text-[13px] sm:gap-2 sm:px-4 sm:text-sm"
          >
            <Plus className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" strokeWidth={2.5} />
            Novo lançamento
          </Link>
        </div>
      </header>
      <Suspense fallback={<div className="h-72 animate-pulse rounded-[1.75rem] bg-brand-950/[0.05] dark:bg-white/[0.06]" />}>
        <TransactionsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
