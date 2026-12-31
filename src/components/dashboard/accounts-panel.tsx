import Link from "next/link";
import { ArrowRight, ListChecks } from "@/components/ui/icons";
import { BankMark } from "@/components/ui/bank-mark";
import { ACCOUNT_TYPE_LABELS } from "@/lib/finance/labels";
import { formatBRL } from "@/lib/finance/money";
import { panelClass } from "@/lib/ui/form-styles";

export type AccountSummary = { id: string; name: string; type: string; balance: number };

export function AccountsPanel({ accounts }: { accounts: AccountSummary[] }) {
    const sorted = [...accounts].sort((a, b) => b.balance - a.balance || a.name.localeCompare(b.name, "pt-BR"));

    return (
        <section className={`${panelClass} min-w-0 animate-fade-up`}>
            <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2.5 text-base font-semibold">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-500/12 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                        <ListChecks className="h-[1.15rem] w-[1.15rem]" />
                    </span>
                    Suas contas
                </h2>
                <Link
                    href="/contas"
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-600 transition hover:text-emerald-700 hover:underline dark:text-emerald-400"
                >
                    Gerenciar <ArrowRight className="h-3.5 w-3.5" />
                </Link>
            </div>

            {accounts.length === 0 ? (
                <p className="mt-3 rounded-2xl border border-dashed border-gray-300 p-5 text-center text-sm text-gray-500 dark:border-gray-700">
                    Você ainda não tem contas.{" "}
                    <Link href="/contas" className="font-medium text-emerald-600 hover:underline">
                        Crie a primeira
                    </Link>
                    .
                </p>
            ) : (
                <ul className="mt-2 divide-y divide-gray-100 dark:divide-gray-800">
                    {sorted.map((a) => (
                        <li key={a.id} className="flex items-center gap-3 py-3">
                            <BankMark name={a.name} type={a.type} solid />
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-semibold">{a.name}</p>
                                <p className="mt-0.5 truncate text-xs text-gray-500">
                                    {ACCOUNT_TYPE_LABELS[a.type] ?? a.type}
                                </p>
                            </div>
                            <span
                                className={`shrink-0 text-sm font-bold tabular-nums ${a.balance < 0 ? "text-rose-500" : "text-slate-900 dark:text-white"
                                    }`}
                            >
                                {formatBRL(a.balance)}
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
