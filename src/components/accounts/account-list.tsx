import { connection } from "next/server";
import { Archive, Plus, Wallet } from "@/components/ui/icons";
import { Collapsible } from "@/components/ui/collapsible";
import { accountColor } from "@/lib/finance/account-style";
import { formatBRL, sumMoney } from "@/lib/finance/money";
import { isMissingAccountLinkError } from "@/lib/supabase/schema-errors";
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

const GRID = "grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3";

export async function AccountList() {
  await connection();

  const supabase = await createClient();
  const [accountsRes, balancesRes, cardsRes] = await Promise.all([
    supabase
      .from("financial_accounts")
      .select("id, name, type, initial_balance, is_archived")
      .order("name"),
    supabase.from("account_balances").select("account_id, balance"),
    supabase.from("credit_cards").select("id, name, account_id").order("name"),
  ]);

  if (accountsRes.error || balancesRes.error) {
    console.error("contas:", accountsRes.error ?? balancesRes.error);
    return <p className="text-sm text-red-600">Não foi possível carregar as contas.</p>;
  }

  let cardsData: { id: string; name: string; account_id?: string | null }[] = [];
  if (cardsRes.error) {
    if (!isMissingAccountLinkError(cardsRes.error)) {
      console.error("contas: cartões:", cardsRes.error.code, cardsRes.error.message);
      return <p className="text-sm text-red-600">Não foi possível carregar as contas.</p>;
    }
    // Migration de vínculo ainda não aplicada: exibe as contas normalmente, sem os cartões.
    const fallback = await supabase.from("credit_cards").select("id, name").order("name");
    if (fallback.error) {
      console.error("contas: cartões:", fallback.error.code, fallback.error.message);
      return <p className="text-sm text-red-600">Não foi possível carregar as contas.</p>;
    }
    cardsData = (fallback.data ?? []) as { id: string; name: string }[];
  } else {
    cardsData = (cardsRes.data ?? []) as { id: string; name: string; account_id: string | null }[];
  }

  const balanceById = new Map<string, number>(
    (balancesRes.data ?? []).map((b: { account_id: string; balance: number | string }) => [
      b.account_id,
      Number(b.balance),
    ])
  );

  const cardsByAccount = new Map<string, { id: string; name: string }[]>();
  for (const card of cardsData) {
    if (!card.account_id) continue;
    const list = cardsByAccount.get(card.account_id) ?? [];
    list.push({ id: card.id, name: card.name });
    cardsByAccount.set(card.account_id, list);
  }

  const accounts = (accountsRes.data ?? []) as AccountData[];
  const active = accounts.filter((a) => !a.is_archived);
  const archived = accounts.filter((a) => a.is_archived);

  const balanceOf = (a: AccountData) => balanceById.get(a.id) ?? 0;
  const total = sumMoney(active.map(balanceOf));
  const positiveTotal = sumMoney(active.map((a) => Math.max(balanceOf(a), 0)));
  const positiveCents = Math.round(positiveTotal * 100);
  const negativeCount = active.filter((a) => balanceOf(a) < 0).length;

  /** Maior saldo primeiro; empate mantém a ordem alfabética. */
  const activeSorted = [...active].sort((a, b) => {
    const diff = Math.round(balanceOf(b) * 100) - Math.round(balanceOf(a) * 100);
    return diff !== 0 ? diff : a.name.localeCompare(b.name, "pt-BR");
  });

  /** Fatia (0 a 100) de uma conta no total positivo; null quando não faz sentido mostrar. */
  const shareOf = (a: AccountData): number | null => {
    const cents = Math.round(balanceOf(a) * 100);
    if (a.is_archived || active.length < 2 || positiveCents <= 0 || cents <= 0) return null;
    return (cents / positiveCents) * 100;
  };

  const segments = activeSorted
    .filter((a) => balanceOf(a) > 0)
    .map((a) => ({
      id: a.id,
      name: a.name,
      color: accountColor(a.name, a.type),
      percent: positiveCents > 0 ? (Math.round(balanceOf(a) * 100) / positiveCents) * 100 : 0,
    }));

  const renderRow = (a: AccountData) => (
    <AccountRow
      key={a.id}
      id={a.id}
      name={a.name}
      type={a.type}
      initialBalance={Number(a.initial_balance)}
      balance={balanceOf(a)}
      archived={a.is_archived}
      share={shareOf(a)}
      cards={cardsByAccount.get(a.id) ?? []}
    />
  );

  return (
    <div className="space-y-5">
      {active.length > 0 && (
        <section className="animate-fade-up min-w-0 rounded-[1.75rem] border border-brand-950/[0.06] bg-linear-to-br from-white via-white to-brand-50/70 p-5 shadow-[0_24px_60px_-38px_rgba(15,50,95,0.45)] backdrop-blur-xl dark:border-white/[0.07] dark:from-gray-900/85 dark:via-gray-900/85 dark:to-brand-950/30 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Saldo total</p>
              <p
                className={`mt-1 truncate text-3xl font-bold tracking-tight tabular-nums sm:text-4xl ${total < 0 ? "text-red-600 dark:text-red-400" : ""
                  }`}
              >
                {formatBRL(total)}
              </p>
              <p className="mt-1.5 text-xs text-gray-500">
                {active.length} {active.length === 1 ? "conta ativa" : "contas ativas"}
                {negativeCount > 0 && (
                  <>
                    {" · "}
                    <span className="font-medium text-red-600 dark:text-red-400">
                      {negativeCount} com saldo negativo
                    </span>
                  </>
                )}
              </p>
            </div>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-brand-400 to-brand-600 text-white shadow-[0_12px_24px_-12px_rgba(22,159,240,0.85)]">
              <Wallet className="h-5 w-5" />
            </span>
          </div>

          {segments.length > 1 && (
            <>
              <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                {segments.map((s) => (
                  <div
                    key={s.id}
                    title={`${s.name}: ${s.percent.toFixed(0)}%`}
                    style={{ width: `${s.percent}%`, backgroundColor: s.color }}
                  />
                ))}
              </div>
              <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                {segments.slice(0, 4).map((s) => (
                  <li key={s.id} className="flex min-w-0 items-center gap-1.5">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
                    <span className="truncate font-medium">{s.name}</span>
                    <span className="text-gray-500">{s.percent.toFixed(0)}%</span>
                  </li>
                ))}
                {segments.length > 4 && <li className="text-gray-500">+{segments.length - 4} contas</li>}
              </ul>
            </>
          )}
        </section>
      )}

      {accounts.length === 0 && (
        <div className="rounded-3xl border border-dashed border-gray-300 p-8 text-center dark:border-gray-700">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-linear-to-br from-brand-400 to-brand-600 text-white shadow-[0_12px_24px_-12px_rgba(22,159,240,0.85)]">
            <Wallet className="h-6 w-6" />
          </span>
          <p className="mt-3 font-semibold">Nenhuma conta ainda</p>
          <p className="mt-1 text-sm text-gray-500">Cadastre a primeira abaixo para começar a lançar.</p>
        </div>
      )}

      <Collapsible icon={Plus} title="Adicionar conta" defaultOpen={accounts.length === 0}>
        <NewAccountForm />
      </Collapsible>

      {active.length > 0 && (
        <section>
          <h2 className="flex items-center gap-2 px-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
            Contas ativas
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium normal-case text-gray-600 dark:bg-gray-800 dark:text-gray-400">
              {active.length}
            </span>
          </h2>
          <ul className={`${GRID} mt-2`}>{activeSorted.map(renderRow)}</ul>
        </section>
      )}

      {archived.length > 0 && (
        <Collapsible icon={Archive} title={`Contas arquivadas (${archived.length})`}>
          <ul className={GRID}>{archived.map(renderRow)}</ul>
        </Collapsible>
      )}
    </div>
  );
}
