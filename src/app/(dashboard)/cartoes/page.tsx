import { Suspense } from "react";
import { AddCardButton } from "@/components/cards/add-card-button";
import { CardList } from "@/components/cards/card-list";

export default function CartoesPage() {
  return (
    <div className="space-y-5">
      <header className="animate-fade-up flex flex-wrap items-end justify-between gap-3 pt-1">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-600 dark:text-brand-400">
            Carteira
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight sm:text-3xl">Cartões</h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-gray-400">
            Acompanhe faturas, limites e compras de cada cartão.
          </p>
        </div>
        <AddCardButton />
      </header>
      <Suspense
        fallback={
          <div className="h-60 animate-pulse rounded-[2rem] border border-brand-950/[0.06] bg-white/70 dark:border-white/[0.07] dark:bg-gray-900/60" />
        }
      >
        <CardList />
      </Suspense>
    </div>
  );
}
