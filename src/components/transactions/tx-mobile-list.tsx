import Link from "next/link";
import { DeletePurchaseButton } from "@/components/cards/delete-purchase-button";
import { BankMark } from "@/components/ui/bank-mark";
import { dayLabel } from "@/lib/finance/dates";
import { formatBRL } from "@/lib/finance/money";
import { DeleteTransactionButton } from "./delete-transaction-button";
import { TxBubble } from "./tx-bubble";
import {
    AMOUNT_STYLE,
    RAIL,
    dayNet,
    editHref,
    isCardExpense,
    isInstallment,
    placeOf,
    showsCategory,
    type DayGroup,
} from "./tx-model";

export function TxMobileList({ groups, today }: { groups: DayGroup[]; today: string }) {
    return (
        <div className="space-y-4">
            {groups.map((g) => {
                const net = dayNet(g.items);
                return (
                    <section key={g.date}>
                        {/* O dia fica fixo no topo enquanto você rola a lista */}
                        <h2 className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-5 -mx-4 flex items-center justify-between bg-[#f4f8fd]/90 px-5 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500 backdrop-blur md:top-[calc(3rem+env(safe-area-inset-top))] md:mx-0 md:rounded-xl md:px-3 dark:bg-[#0a1120]/90 dark:text-gray-400">
                            <span>{dayLabel(g.date, today)}</span>
                            {net !== 0 && (
                                <span
                                    className={`normal-case tabular-nums ${net > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-slate-500 dark:text-gray-400"
                                        }`}
                                >
                                    {net > 0 ? "+" : "−"}
                                    {formatBRL(Math.abs(net))}
                                </span>
                            )}
                        </h2>

                        <ul className="mt-1.5 divide-y divide-brand-950/[0.05] overflow-hidden rounded-[1.5rem] border border-brand-950/[0.06] bg-white/85 shadow-[0_24px_60px_-38px_rgba(15,50,95,0.45)] backdrop-blur-xl dark:divide-white/[0.05] dark:border-white/[0.07] dark:bg-gray-900/80">
                            {g.items.map((t) => {
                                const amount = AMOUNT_STYLE[t.type];
                                const place = placeOf(t);
                                const href = editHref(t);

                                const content = (
                                    <>
                                        <TxBubble t={t} />
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate font-semibold">
                                                {t.description}
                                                {isInstallment(t) && (
                                                    <span className="ml-2 rounded bg-brand-500/10 px-1.5 py-0.5 text-xs font-normal text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                                                        {t.installment_number}/{t.installments_count}
                                                    </span>
                                                )}
                                            </p>
                                            <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-slate-500 dark:text-gray-400">
                                                {showsCategory(t) && (
                                                    <>
                                                        <span className="truncate">{t.category?.name ?? "Sem categoria"}</span>
                                                        <span aria-hidden>·</span>
                                                    </>
                                                )}
                                                {place.markName && <BankMark name={place.markName} type={place.markType} size="xs" onlyBank />}
                                                <span className="truncate">{place.label}</span>
                                                {t.status === "pending" && (
                                                    <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-amber-700 dark:bg-amber-950 dark:text-amber-400">
                                                        Pendente
                                                    </span>
                                                )}
                                            </p>
                                        </div>
                                        <span className={`shrink-0 text-sm font-bold tabular-nums sm:text-base ${amount.color}`}>
                                            {amount.sign}
                                            {formatBRL(Number(t.amount))}
                                        </span>
                                    </>
                                );

                                return (
                                    <li key={t.id} className="relative flex items-center">
                                        <span
                                            aria-hidden
                                            className="absolute bottom-3 left-0 top-3 w-1 rounded-r-full"
                                            style={{ backgroundColor: RAIL[t.type] }}
                                        />
                                        {href ? (
                                            <Link
                                                href={href}
                                                aria-label={`Editar ${t.description}`}
                                                className="flex min-w-0 flex-1 items-center gap-3 py-3.5 pl-4 pr-2 transition hover:bg-brand-50/50 dark:hover:bg-white/[0.04]"
                                            >
                                                {content}
                                            </Link>
                                        ) : (
                                            <div className="flex min-w-0 flex-1 items-center gap-3 py-3.5 pl-4 pr-2">{content}</div>
                                        )}
                                        <div className="pr-2">
                                            {isCardExpense(t) && t.purchase_group_id ? (
                                                <DeletePurchaseButton groupId={t.purchase_group_id} />
                                            ) : (
                                                <DeleteTransactionButton id={t.id} />
                                            )}
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                );
            })}
        </div>
    );
}
