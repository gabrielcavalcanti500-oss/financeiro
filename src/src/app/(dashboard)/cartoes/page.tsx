import { Suspense } from "react";
import { CardList } from "@/components/cards/card-list";

export default function CartoesPage() {
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Cartões</h1>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-3xl bg-gray-200 dark:bg-gray-800" />}>
        <CardList />
      </Suspense>
    </div>
  );
}