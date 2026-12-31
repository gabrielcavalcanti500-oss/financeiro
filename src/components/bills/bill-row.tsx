import { Check, Repeat } from "@/components/ui/icons";
import { categoryIcon } from "@/lib/finance/category-icons";
import { daysBetweenISO, formatDateBR } from "@/lib/finance/dates";
import { dueText, type DueTone } from "@/lib/finance/due";
import { formatBRL } from "@/lib/finance/money";
import { PayButton } from "./pay-button";

export type Bill = {
    id: string;
    type: "income" | "expense";
    description: string;
    amount: number | string;
    transaction_date: string;
    recurring_id: string | null;
    account: { name: string } | null;
    category: { name: string; color: string } | null;
};

export const DUE_PILL_CLASS: Record<DueTone, string> = {
    red: "bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400",
    amber: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400",
    gray: "bg-slate-100 text-slate-500 dark:bg-gray-800 dark:text-gray-400",
};

type Props = {
    bill: Bill;
    today: string;
    compact?: boolean;
    /** Quando true, mostra a caixa de seleção e esconde o botão Pagar. */
    selectable?: boolean;
    selected?: boolean;
    onSelectChange?: () => void;
    /** Controla o botão Pagar/Receber (escondido durante a seleção em lote). */
    showPay?: boolean;
    onPaid?: () => void;
};

export function BillRow({
    bill,
    today,
    compact = false,
    selectable = false,
    selected = false,
    onSelectChange,
    showPay = true,
    onPaid,
}: Props) {
    const Icon = categoryIcon(bill.category?.name ?? "");
    const color = bill.category?.color ?? "#94a3b8";
    const due = dueText(daysBetweenISO(today, bill.transaction_date), bill.type);
    const isIncome = bill.type === "income";

    return (
        <li
            className={
                compact
                    ? "flex items-center gap-2.5 py-3"
                    : `flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3.5 transition sm:flex-nowrap sm:gap-x-3.5 sm:px-5 ${
                          selected
                              ? "bg-emerald-50/70 dark:bg-emerald-950/25"
                              : "hover:bg-emerald-50/40 dark:hover:bg-gray-800/40"
                      }`
            }
        >
            {selectable && (
                <button
                    type="button"
                    role="checkbox"
                    aria-checked={selected}
                    aria-label={`Selecionar ${bill.description}`}
                    onClick={onSelectChange}
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition active:scale-90 ${
                        selected
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-slate-300 bg-white text-transparent hover:border-emerald-400 dark:border-gray-600 dark:bg-gray-900"
                    }`}
                >
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                </button>
            )}

            <span
                className={`flex shrink-0 items-center justify-center rounded-full ${compact ? "h-9 w-9" : "h-10 w-10 sm:h-11 sm:w-11"}`}
                style={{ backgroundColor: `${color}20`, color }}
            >
                {/* eslint-disable-next-line react-hooks/static-components */}
                <Icon className={compact ? "h-[1.05rem] w-[1.05rem]" : "h-5 w-5"} />
            </span>

            <div className="min-w-0 flex-1">
                <p
                    className={`flex min-w-0 items-center gap-1.5 font-semibold text-slate-800 dark:text-gray-100 ${compact ? "text-[0.83rem] sm:text-sm" : "text-sm"
                        }`}
                >
                    <span className="truncate">{bill.description}</span>
                    {bill.recurring_id && (
                        <span
                            title="Conta fixa"
                            className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-gray-800 dark:text-gray-400"
                        >
                            <Repeat className="h-2.5 w-2.5" aria-label="Conta fixa" />
                        </span>
                    )}
                </p>
                <div
                    className={`flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-slate-500 dark:text-gray-400 ${compact ? "mt-0.5" : "mt-1"
                        }`}
                >
                    <span className="whitespace-nowrap">{formatDateBR(bill.transaction_date)}</span>
                    {!compact && (
                        <>
                            <span aria-hidden className="text-slate-300 dark:text-gray-700">
                                •
                            </span>
                            <span className="truncate">{bill.account?.name ?? "Conta"}</span>
                            <span
                                className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-semibold leading-none ${DUE_PILL_CLASS[due.tone]}`}
                            >
                                {due.text}
                            </span>
                        </>
                    )}
                </div>
            </div>

            <div
                className={
                    compact
                        ? "flex shrink-0 items-center gap-2.5"
                        : `flex w-full shrink-0 items-center justify-between gap-3 sm:w-auto sm:justify-end sm:pl-0 ${
                              selectable ? "pl-[5.5rem]" : "pl-13"
                          }`
                }
            >
                <span
                    className={`shrink-0 font-bold tabular-nums ${compact ? "text-xs sm:text-sm" : "text-sm"} ${isIncome ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500 dark:text-rose-400"
                        }`}
                >
                    {isIncome ? "+" : "−"}
                    {formatBRL(Number(bill.amount))}
                </span>

                {showPay && !selectable && (
                    <PayButton id={bill.id} type={bill.type} onPaid={onPaid} />
                )}
            </div>
        </li>
    );
}
