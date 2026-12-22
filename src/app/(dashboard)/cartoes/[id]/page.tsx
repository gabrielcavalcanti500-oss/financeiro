import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, FileUp } from "lucide-react";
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
      <div className="flex items-center gap-3">
        <Link
          href="/cartoes"
          aria-label="Voltar para cartões"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-200/80 bg-white text-gray-600 shadow-sm transition hover:bg-gray-100 active:scale-95 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Cartão</h1>
        <Link
          href={`/importar?cartao=${id}`}
          className="ml-auto inline-flex h-10 items-center gap-1.5 rounded-full border border-emerald-200 bg-white px-3.5 text-xs font-bold text-emerald-700 shadow-sm transition hover:bg-emerald-50 active:scale-95 dark:border-emerald-900/60 dark:bg-gray-900 dark:text-emerald-400 dark:hover:bg-emerald-950/40 sm:px-4 sm:text-sm"
        >
          <FileUp className="h-4 w-4" />
          Importar fatura
        </Link>
      </div>

      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-gray-200 dark:bg-gray-800" />}>
        <CardDetail params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}