import { Suspense } from "react";
import { ReportsContent } from "@/components/reports/reports-content";

function ReportsSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="h-12 rounded-2xl bg-gray-200 dark:bg-gray-800 lg:w-64" />
        <div className="h-12 rounded-2xl bg-gray-200 dark:bg-gray-800 lg:w-64" />
      </div>
      <div className="h-56 rounded-3xl bg-gray-200 dark:bg-gray-800" />
      <div className="grid grid-cols-2 gap-3 sm:gap-5">
        <div className="h-36 rounded-2xl bg-gray-200 dark:bg-gray-800" />
        <div className="h-36 rounded-2xl bg-gray-200 dark:bg-gray-800" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-80 rounded-3xl bg-gray-200 dark:bg-gray-800" />
        <div className="h-80 rounded-3xl bg-gray-200 dark:bg-gray-800" />
      </div>
    </div>
  );
}

export default function RelatoriosPage({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string; ano?: string; mes?: string }>;
}) {
  return (
    <div className="space-y-5">
      <header className="animate-fade-up pt-1">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Relatórios</h1>
        <p className="mt-0.5 text-sm text-gray-500">
          Acompanhe resultados, categorias e tendências do seu dinheiro.
        </p>
      </header>
      <Suspense fallback={<ReportsSkeleton />}>
        <ReportsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
