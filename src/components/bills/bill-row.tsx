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

export function BillRow({ bill, today }: { bill: Bill; today: string }) {
    const Icon = categoryIcon(bill.category?.name ?? "");
    const color = bill.category?.color ?? "#94a3b8";
    const due = dueText(daysBetweenISO(today, bill.transaction_date), bill.type);
    const isIncome = bill.type === "income";

    return (
        <li className="flex items-center gap-3 p-4">
            <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                style={{ backgroundColor: `${color}26`, color }}
            >
                <Icon className="h-5 w-5" />
            </span>

            <div className="min-w-0 flex-1">
                <p className="truncate font-medium">
                    {bill.description}
                    {bill.recurring_id && (
                        <Repeat className="ml-1.5 inline h-3.5 w-3.5 text-gray-400" aria-label="Conta fixa" />
                    )}
                </p>
                <p className="truncate text-xs text-gray-500">
                    {formatDateBR(bill.transaction_date).slice(0, 5)} · {bill.account?.name ?? "Conta"} ·{" "}
                    <span className={DUE_TONE_CLASS[due.tone]}>{due.text}</span>
                </p>
            </div>

            <span
                className={`shrink-0 font-semibold tabular-nums ${isIncome ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"
                    }`}
            >
                {isIncome ? "+" : "−"}
                {formatBRL(Number(bill.amount))}
            </span>

            <PayButton id={bill.id} type={bill.type} />
        </li>
    );
}