import type { LucideIcon } from "lucide-react";
import { Sparkline } from "@/components/ui/sparkline";
import { percentChange } from "@/lib/finance/money";

const TONES = {
    income: {
        bubble: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400",
        value: "text-green-700 dark:text-green-400",
        stroke: "#22c55e",
    },
    expense: {
        bubble: "bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-400",
        value: "text-red-600 dark:text-red-400",
        stroke: "#ef4444",
    },
} as const;

export function StatTile({
    title,
    value,
    icon: Icon,
    tone,
    series,
    id,
    current,
    previous,
    goodWhenUp,
}: {
    title: string;
    value: string;
    icon: LucideIcon;
    tone: keyof typeof TONES;
    series: number[];
    id: string;
    current: number;
    previous: number;
    goodWhenUp: boolean;
}) {
    const t = TONES[tone];
    const change = percentChange(current, previous);
    const showChange = change !== null && Math.round(change) !== 0;
    const up = (change ?? 0) > 0;
    const good = up === goodWhenUp;

    return (
        <div className="animate-fade-up relative overflow-hidden rounded-3xl border border-gray-200/80 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="relative z-10 flex items-center justify-between gap-2">
                <span className={`flex h-9 w-9 items-center justify-center rounded-full ${t.bubble}`}>
                    <Icon className="h-4.5 w-4.5" />
                </span>
                {showChange && (
                    <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${good
                                ? "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400"
                                : "bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-400"
                            }`}
                    >
                        {up ? "▲" : "▼"} {Math.abs(change ?? 0).toFixed(0)}%
                    </span>
                )}
            </div>

            <p className="relative z-10 mt-3 text-xs font-medium text-gray-500">{title}</p>
            <p className={`relative z-10 mt-0.5 truncate text-lg font-bold tracking-tight tabular-nums sm:text-2xl ${t.value}`}>
                {value}
            </p>

            <div aria-hidden className="pointer-events-none mt-3 h-10 sm:h-12">
                <Sparkline values={series} stroke={t.stroke} id={id} className="h-full w-full" />
            </div>
        </div>
    );
}