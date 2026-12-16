import { Suspense } from "react";
import { BudgetsContent } from "@/components/budgets/budgets-content";

export default function OrcamentosPage({
  searchParams,
}: {
  searchParams: Promise<{ ano?: string; mes?: string }>;
}) {
  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold sm:text-2xl">Orçamentos</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-gray-200 dark:bg-gray-800" />}>
        <BudgetsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}