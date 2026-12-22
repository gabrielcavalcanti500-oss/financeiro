import { Suspense } from "react";
import Link from "next/link";
import { FileUp } from "lucide-react";
import { TransactionsContent } from "@/components/transactions/transactions-content";

export default function LancamentosPage({
  searchParams,
}: {
  searchParams: Promise<{ ano?: string; mes?: string; tipo?: string; q?: string }>;
}) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Lançamentos</h1>
        <Link
          href="/importar"
          className="inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/90 px-4 py-2.5 text-sm font-semibold text-emerald-700 shadow-[0_10px_28px_-18px_rgba(6,78,59,0.45)] backdrop-blur transition hover:bg-white hover:text-emerald-800 active:scale-95 dark:border-gray-800 dark:bg-gray-900/90 dark:text-emerald-400 dark:hover:bg-gray-800 dark:hover:text-emerald-300"
        >
          <FileUp className="h-4 w-4" />
          Importar extrato
        </Link>
      </div>
      <Suspense fallback={<div className="h-72 animate-pulse rounded-3xl bg-gray-200 dark:bg-gray-800" />}>
        <TransactionsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
