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
                        <h2 className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-5 -mx-4 flex items-center justify-between bg-gray-50/90 px-5 py-2 text-xs font-semibold uppercase tracking-wide text-gray-500 backdrop-blur md:-mx-8 md:px-9 dark:bg-gray-950/90">
                            <span>{dayLabel(g.date, today)}</span>
                            {net !== 0 && (
                                <span
                                    className={`normal-case tabular-nums ${net > 0 ? "text-green-600 dark:text-green-400" : "text-gray-500"
                                        }`}
                                >
                                    {net > 0 ? "+" : "−"}
                                    {formatBRL(Math.abs(net))}
                                </span>
                            )}
                        </h2>

                        <ul className="mt-1 divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-900">
                            {g.items.map((t) => {
                                const amount = AMOUNT_STYLE[t.type];
                                const place = placeOf(t);
                                const href = editHref(t);

                                const content = (
                                    <>
                                        <TxBubble t={t} />
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate font-medium">
                                                {t.description}
                                                {isInstallment(t) && (
                                                    <span className="ml-2 rounded bg-gray-100 px-1.5 py-0.5 text-xs font-normal text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                                                        {t.installment_number}/{t.installments_count}
                                                    </span>
                                                )}
                                            </p>
                                            <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-gray-500">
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
                                        <span className={`shrink-0 font-semibold tabular-nums ${amount.color}`}>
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
                                                className="flex min-w-0 flex-1 items-center gap-3 py-3.5 pl-4 pr-2 transition hover:bg-gray-50 dark:hover:bg-gray-800/50"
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