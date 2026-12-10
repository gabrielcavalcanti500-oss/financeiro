import Link from "next/link";
import { Pencil } from "lucide-react";
import { DeletePurchaseButton } from "@/components/cards/delete-purchase-button";
import { BankMark } from "@/components/ui/bank-mark";
import { dayLabel, formatDateBR } from "@/lib/finance/dates";
import { formatBRL } from "@/lib/finance/money";
import { DeleteTransactionButton } from "./delete-transaction-button";
import { TxBubble } from "./tx-bubble";
import { AMOUNT_STYLE, editHref, isCardExpense, isInstallment, placeOf, showsCategory, type TxRow } from "./tx-model";

const TH = "px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-gray-500";

export function TxTable({ items, today }: { items: TxRow[]; today: string }) {
    return (
        <div className="overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <table className="w-full text-sm">
                <thead className="border-b border-gray-100 bg-gray-50/70 dark:border-gray-800 dark:bg-gray-950/40">
                    <tr>
                        <th className={`${TH} w-28`}>Data</th>
                        <th className={TH}>Descrição</th>
                        <th className={TH}>Categoria</th>
                        <th className={TH}>Conta / cartão</th>
                        <th className={`${TH} text-right`}>Valor</th>
                        <th className="w-24 px-2" />
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {items.map((t) => {
                        const amount = AMOUNT_STYLE[t.type];
                        const place = placeOf(t);
                        const href = editHref(t);
                        const rel = dayLabel(t.transaction_date, today);
                        const relative = rel === "Hoje" || rel === "Ontem" ? rel : null;

                        return (
                            <tr key={t.id} className="group transition hover:bg-gray-50 dark:hover:bg-gray-800/40">
                                <td className="whitespace-nowrap px-4 py-3">
                                    <span className="font-medium tabular-nums">{formatDateBR(t.transaction_date).slice(0, 5)}</span>
                                    {relative && <span className="block text-xs text-gray-500">{relative}</span>}
                                </td>

                                <td className="px-4 py-3">
                                    <div className="flex items-center gap-3">
                                        <TxBubble t={t} size="sm" />
                                        <div className="min-w-0">
                                            <p className="truncate font-medium">
                                                {t.description}
                                                {isInstallment(t) && (
                                                    <span className="ml-2 rounded bg-gray-100 px-1.5 py-0.5 text-xs font-normal text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                                                        {t.installment_number}/{t.installments_count}
                                                    </span>
                                                )}
                                                {t.status === "pending" && (
                                                    <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-normal text-amber-700 dark:bg-amber-950 dark:text-amber-400">
                                                        Pendente
                                                    </span>
                                                )}
                                            </p>
                                        </div>
                                    </div>
                                </td>

                                <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                                    {showsCategory(t) ? (
                                        <span className="inline-flex items-center gap-2">
                                            <span
                                                className="h-2.5 w-2.5 rounded-full"
                                                style={{ backgroundColor: t.category?.color ?? "#94a3b8" }}
                                            />
                                            {t.category?.name ?? "Sem categoria"}
                                        </span>
                                    ) : (
                                        <span className="text-gray-400">{t.type === "transfer" ? "Transferência" : "Pagamento de fatura"}</span>
                                    )}
                                </td>

                                <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                                    <span className="inline-flex items-center gap-2">
                                        {place.markName && <BankMark name={place.markName} type={place.markType} size="xs" onlyBank />}
                                        {place.label}
                                    </span>
                                </td>

                                <td className={`whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums ${amount.color}`}>
                                    {amount.sign}
                                    {formatBRL(Number(t.amount))}
                                </td>

                                <td className="px-2 py-3">
                                    <div className="flex items-center justify-end opacity-0 transition focus-within:opacity-100 group-hover:opacity-100">
                                        {href && (
                                            <Link
                                                href={href}
                                                aria-label={`Editar ${t.description}`}
                                                className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800"
                                            >
                                                <Pencil className="h-4 w-4" />
                                            </Link>
                                        )}
                                        {isCardExpense(t) && t.purchase_group_id ? (
                                            <DeletePurchaseButton groupId={t.purchase_group_id} />
                                        ) : (
                                            <DeleteTransactionButton id={t.id} />
                                        )}
                                    </div>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}