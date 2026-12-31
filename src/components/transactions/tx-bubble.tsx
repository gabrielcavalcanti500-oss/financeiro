import { ArrowLeftRight, CreditCard } from "@/components/ui/icons";
import { categoryIcon } from "@/lib/finance/category-icons";
import type { TxRow } from "./tx-model";

export function TxBubble({ t, size = "md" }: { t: TxRow; size?: "sm" | "md" }) {
    const box = size === "sm" ? "h-9 w-9" : "h-10 w-10";

    if (t.type === "transfer" || t.type === "card_payment") {
        const Icon = t.type === "transfer" ? ArrowLeftRight : CreditCard;
        return (
            <span
                className={`flex ${box} shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500 dark:bg-gray-800`}
            >
                <Icon className="h-5 w-5" />
            </span>
        );
    }

    const Icon = categoryIcon(t.category?.name ?? "");
    const color = t.category?.color ?? "#94a3b8";
    return (
        <span
            className={`flex ${box} shrink-0 items-center justify-center rounded-full`}
            style={{ backgroundColor: `${color}26`, color }}
        >
            {/* eslint-disable-next-line react-hooks/static-components */}
            <Icon className="h-5 w-5" />
        </span>
    );
}