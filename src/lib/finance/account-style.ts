import { Banknote, Landmark, PiggyBank, Smartphone, Wallet, type LucideIcon } from "@/components/ui/icons";
import { bankStyle } from "./bank-style";

type Style = { icon: LucideIcon; bubble: string; solid: string; color: string };

const STYLES: Record<string, Style> = {
    checking: {
        icon: Landmark,
        bubble: "bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400",
        solid: "bg-indigo-500 text-white",
        color: "#6366f1",
    },
    cash: {
        icon: Banknote,
        bubble: "bg-brand-100 text-brand-700 dark:bg-brand-950 dark:text-brand-400",
        solid: "bg-teal-500 text-white",
        color: "#22c55e",
    },
    digital_wallet: {
        icon: Smartphone,
        bubble: "bg-violet-100 text-violet-600 dark:bg-violet-950 dark:text-violet-400",
        solid: "bg-violet-500 text-white",
        color: "#8b5cf6",
    },
    savings: {
        icon: PiggyBank,
        bubble: "bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-400",
        solid: "bg-amber-500 text-white",
        color: "#f59e0b",
    },
    other: {
        icon: Wallet,
        bubble: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300",
        solid: "bg-slate-500 text-white",
        color: "#64748b",
    },
};

export function accountStyle(type: string): Style {
    return STYLES[type] ?? STYLES.other;
}

/** Cor de destaque da conta: a do banco, se for reconhecido; senão a do tipo de conta. */
export function accountColor(name: string, type: string): string {
    return bankStyle(name, type)?.color ?? accountStyle(type).color;
}
