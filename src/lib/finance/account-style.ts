import { Banknote, Landmark, PiggyBank, Smartphone, Wallet, type LucideIcon } from "lucide-react";

type Style = { icon: LucideIcon; bubble: string };

const STYLES: Record<string, Style> = {
    checking: {
        icon: Landmark,
        bubble: "bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400",
    },
    cash: {
        icon: Banknote,
        bubble: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400",
    },
    digital_wallet: {
        icon: Smartphone,
        bubble: "bg-violet-100 text-violet-600 dark:bg-violet-950 dark:text-violet-400",
    },
    savings: {
        icon: PiggyBank,
        bubble: "bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-400",
    },
    other: {
        icon: Wallet,
        bubble: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300",
    },
};

export function accountStyle(type: string): Style {
    return STYLES[type] ?? STYLES.other;
}