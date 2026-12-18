import { Suspense } from "react";
import { AccountList } from "@/components/accounts/account-list";

function AccountsSkeleton() {
  return (
    <div className="animate-pulse space-y-5">
      <div className="h-40 rounded-3xl bg-gray-200 dark:bg-gray-800" />
      <div className="h-16 rounded-3xl bg-gray-200 dark:bg-gray-800" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <div className="h-48 rounded-3xl bg-gray-200 dark:bg-gray-800" />
        <div className="h-48 rounded-3xl bg-gray-200 dark:bg-gray-800" />
        <div className="h-48 rounded-3xl bg-gray-200 dark:bg-gray-800" />
      </div>
    </div>
  );
}

export default function ContasPage() {
  return (
    <div className="space-y-5">
      <header className="animate-fade-up pt-1">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Contas</h1>
        <p className="mt-0.5 text-sm text-gray-500">
          Acompanhe o saldo e a distribuição do seu dinheiro.
        </p>
      </header>
      <Suspense fallback={<AccountsSkeleton />}>
        <AccountList />
      </Suspense>
    </div>
  );
}
