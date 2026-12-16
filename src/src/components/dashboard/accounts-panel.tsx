import Link from "next/link";
import { BankMark } from "@/components/ui/bank-mark";
import { accountStyle } from "@/lib/finance/account-style";
import { ACCOUNT_TYPE_LABELS } from "@/lib/finance/labels";
import { formatBRL, sumMoney } from "@/lib/finance/money";
import { panelClass } from "@/lib/ui/form-styles";

export type AccountSummary = { id: string; name: string; type: string; balance: number };

export function AccountsPanel({ accounts }: { accounts: AccountSummary[] }) {
    // A barra mostra a fatia de cada conta no que você tem (só saldos positivos).
    const positiveTotal = sumMoney(accounts.map((a) => Math.max(a.balance, 0)));

    return (
        <section className={panelClass}>
            <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Suas contas</h2>
                <Link href="/contas" className="text-sm font-medium text-green-600 hover:underline">
                    Gerenciar
                </Link>
            </div>

            {accounts.length === 0 ? (
                <p className="mt-3 rounded-2xl border border-dashed border-gray-300 p-5 text-center text-sm text-gray-500 dark:border-gray-700">
                    Você ainda não tem contas.{" "}
                    <Link href="/contas" className="font-medium text-green-600 hover:underline">
                        Crie a primeira
                    </Link>
                    .
                </p>
            ) : (
                <ul className="mt-3 space-y-4">
                    {accounts.map((a) => {
                        const share = positiveTotal > 0 ? (Math.max(a.balance, 0) / positiveTotal) * 100 : 0;
                        return (
                            <li key={a.id}>
                                <div className="flex items-center gap-3">
                                    <BankMark name={a.name} type={a.type} />
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate font-medium">{a.name}</p>
                                        <p className="text-xs text-gray-500">{ACCOUNT_TYPE_LABELS[a.type] ?? a.type}</p>
                                    </div>
                                    <span className={`shrink-0 font-semibold tabular-nums ${a.balance < 0 ? "text-red-600" : ""}`}>
                                        {formatBRL(a.balance)}
                                    </span>
                                </div>
                                {positiveTotal > 0 && accounts.length > 1 && (
                                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                                        <div className="h-full rounded-full bg-green-500" style={{ width: `${share}%` }} />
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}