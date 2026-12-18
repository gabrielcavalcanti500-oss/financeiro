import { Repeat } from "lucide-react";
import { categoryIcon } from "@/lib/finance/category-icons";
import { daysBetweenISO, formatDateBR } from "@/lib/finance/dates";
import { DUE_TONE_CLASS, dueText } from "@/lib/finance/due";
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

export function BillRow({ bill, today, compact = false }: { bill: Bill; today: string; compact?: boolean }) {
    const Icon = categoryIcon(bill.category?.name ?? "");
    const color = bill.category?.color ?? "#94a3b8";
    const due = dueText(daysBetweenISO(today, bill.transaction_date), bill.type);
    const isIncome = bill.type === "income";

    return (
        <li className={compact ? "flex items-center gap-2.5 py-3" : "flex items-center gap-3 p-4"}>
            <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full sm:h-10 sm:w-10"
                style={{ backgroundColor: `${color}22`, color }}
            >
                {/* eslint-disable-next-line react-hooks/static-components */}
                <Icon className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
            </span>

            <div className="min-w-0 flex-1">
                <p className="truncate text-[0.83rem] font-semibold sm:text-sm">
                    {bill.description}
                    {bill.recurring_id && (
                        <Repeat className="ml-1.5 inline h-3.5 w-3.5 text-gray-400" aria-label="Conta fixa" />
                    )}
                </p>
                <p className="mt-0.5 truncate text-xs text-gray-500">
                    {formatDateBR(bill.transaction_date)}
                    {!compact && (
                        <>
                            {" "}
                            · {bill.account?.name ?? "Conta"} ·{" "}
                            <span className={DUE_TONE_CLASS[due.tone]}>{due.text}</span>
                        </>
                    )}
                </p>
            </div>

            <span
                className={`shrink-0 text-xs font-bold tabular-nums sm:text-sm ${isIncome ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500 dark:text-rose-400"
                    }`}
            >
                {isIncome ? "+" : "−"}
                {formatBRL(Number(bill.amount))}
            </span>

            <PayButton id={bill.id} type={bill.type} />
        </li>
    );
}
