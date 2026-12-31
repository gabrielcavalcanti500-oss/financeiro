import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, CreditCard, FileUp } from "@/components/ui/icons";
import { CardDetail } from "@/components/cards/card-detail";

// Página privada e dinâmica (depende do login e do cartão): sem pré-geração no build.
export const instant = false;

export default async function CartaoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ano?: string; mes?: string }>;
}) {
  const { id } = await params;

  return (
    <div className="space-y-5">
      <header className="flex items-center gap-2 sm:gap-3">
        <Link
          href="/cartoes"
          aria-label="Voltar para cartões"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-brand-950/[0.06] bg-white/85 text-slate-600 shadow-[0_18px_40px_-28px_rgba(15,50,95,0.55)] backdrop-blur-xl transition hover:bg-white hover:text-brand-700 active:scale-95 dark:border-white/10 dark:bg-white/[0.04] dark:text-gray-300 dark:hover:bg-white/[0.08] dark:hover:text-brand-300 sm:h-10 sm:w-10"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-brand-500 to-emerald-500 text-white shadow-[0_12px_25px_-12px_rgba(11,134,212,0.75)] sm:h-10 sm:w-10 sm:rounded-2xl">
          <CreditCard className="h-5 w-5" strokeWidth={2.2} />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-extrabold tracking-tight sm:text-2xl">Cartão</h1>
          <p className="hidden text-xs text-slate-500 dark:text-gray-400 sm:block sm:text-sm">
            Faturas, compras e limite em um só lugar.
          </p>
        </div>
        <Link
          href={`/importar?cartao=${id}`}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-brand-950/[0.06] bg-white/85 px-2.5 text-[11px] font-bold text-brand-700 shadow-[0_18px_40px_-28px_rgba(15,50,95,0.55)] backdrop-blur-xl transition hover:bg-white hover:text-brand-800 active:scale-95 min-[380px]:text-xs dark:border-white/10 dark:bg-white/[0.04] dark:text-brand-300 dark:hover:bg-white/[0.08] sm:h-10 sm:px-4 sm:text-sm"
        >
          <FileUp className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          Importar fatura
        </Link>
      </header>

      <Suspense
        fallback={
          <div className="h-96 animate-pulse rounded-[1.75rem] border border-brand-950/[0.06] bg-white/70 dark:border-white/[0.07] dark:bg-gray-900/60" />
        }
      >
        <CardDetail params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
