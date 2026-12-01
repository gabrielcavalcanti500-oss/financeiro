import { connection } from "next/server";
import { Archive, Plus, Wallet } from "lucide-react";
import { Collapsible } from "@/components/ui/collapsible";
import { formatBRL, sumMoney } from "@/lib/finance/money";
import { createClient } from "@/lib/supabase/server";
import { AccountRow } from "./account-row";
import { NewAccountForm } from "./new-account-form";

type AccountData = {
  id: string;
  name: string;
  type: string;
  initial_balance: number | string;
  is_archived: boolean;
};

const GRID = "grid gap-4 md:grid-cols-2";

export async function AccountList() {
  await connection();

  const supabase = await createClient();
  const [accountsRes, balancesRes] = await Promise.all([
    supabase
      .from("financial_accounts")
      .select("id, name, type, initial_balance, is_archived")
      .order("name"),
    supabase.from("account_balances").select("account_id, balance"),
  ]);

  if (accountsRes.error || balancesRes.error) {
    console.error("contas:", accountsRes.error ?? balancesRes.error);
    return <p className="text-sm text-red-600">Não foi possível carregar as contas.</p>;
  }

  const balanceById = new Map<string, number>(
    (balancesRes.data ?? []).map((b: { account_id: string; balance: number | string }) => [
      b.account_id,
      Number(b.balance),
    ])
  );

  const accounts = (accountsRes.data ?? []) as AccountData[];
  const active = accounts.filter((a) => !a.is_archived);
  const archived = accounts.filter((a) => a.is_archived);
  const total = sumMoney(active.map((a) => balanceById.get(a.id) ?? 0));

  const renderRow = (a: AccountData) => (
    <AccountRow
      key={a.id}
      id={a.id}
      name={a.name}
      type={a.type}
      initialBalance={Number(a.initial_balance)}
      balance={balanceById.get(a.id) ?? 0}
      archived={a.is_archived}
    />
  );

  return (
    <div className="space-y-5">
      {active.length > 0 && (
        <section className="relative overflow-hidden rounded-3xl bg-linear-to-br from-green-600 via-green-600 to-emerald-700 p-5 text-white shadow-lg shadow-green-900/10 dark:from-green-700 dark:via-green-800 dark:to-gray-900">
          <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
          <div aria-hidden className="pointer-events-none absolute -bottom-20 right-12 h-44 w-44 rounded-full bg-white/5" />
          <p className="relative text-sm font-medium text-green-100">Saldo total</p>
          <p className="relative mt-1 text-3xl font-bold tracking-tight tabular-nums">{formatBRL(total)}</p>
          <p className="relative mt-3 text-xs text-green-100">
            {active.length} {active.length === 1 ? "conta ativa" : "contas ativas"}
          </p>
        </section>
      )}

      {accounts.length === 0 && (
        <div className="rounded-3xl border border-dashed border-gray-300 p-8 text-center dark:border-gray-700">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400">
            <Wallet className="h-6 w-6" />
          </span>
          <p className="mt-3 font-semibold">Nenhuma conta ainda</p>
          <p className="mt-1 text-sm text-gray-500">Cadastre a primeira abaixo para começar a lançar.</p>
        </div>
      )}

      {active.length > 0 && <ul className={GRID}>{active.map(renderRow)}</ul>}

      <Collapsible icon={Plus} title="Adicionar conta" defaultOpen={accounts.length === 0}>
        <NewAccountForm />
      </Collapsible>

      {archived.length > 0 && (
        <Collapsible icon={Archive} title={`Contas arquivadas (${archived.length})`}>
          <ul className={GRID}>{archived.map(renderRow)}</ul>
        </Collapsible>
      )}
    </div>
  );
}