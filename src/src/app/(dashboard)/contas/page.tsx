import { Suspense } from "react";
import { AccountList } from "@/components/accounts/account-list";

export default function ContasPage() {
  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold sm:text-2xl">Contas</h1>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-3xl bg-gray-200 dark:bg-gray-800" />}>
        <AccountList />
      </Suspense>
    </div>
  );
}