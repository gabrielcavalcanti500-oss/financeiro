import type { LucideIcon } from "lucide-react";
import { Sparkline } from "@/components/ui/sparkline";
import { percentChange } from "@/lib/finance/money";

const TONES = {
    income: {
        bubble: "bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400",
        stroke: "#10b981",
    },
    expense: {
        bubble: "bg-rose-100 text-rose-500 dark:bg-rose-950 dark:text-rose-400",
        stroke: "#f43f5e",
    },
} as const;

function formatChange(change: number): string {
    const abs = Math.abs(change);
    const text = abs >= 10 ? abs.toFixed(0) : abs.toFixed(2);
    return text.replace(".", ",");
}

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
        <div className="animate-fade-up relative flex min-w-0 flex-col overflow-hidden rounded-3xl border border-gray-200/60 bg-white p-3.5 shadow-[0_18px_45px_-28px_rgba(6,78,59,0.35)] dark:border-gray-800 dark:bg-gray-900 sm:p-4 xl:p-5">
            <div className="flex items-start gap-2 sm:gap-2.5">
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full sm:h-9 sm:w-9 ${t.bubble}`}>
                    <Icon className="h-4 w-4 sm:h-[1.05rem] sm:w-[1.05rem]" strokeWidth={2.5} />
                </span>
                {/* Título e badge quebram linha em telas estreitas sem cortar o texto. */}
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-1">
                    <p className="min-w-0 text-xs font-medium leading-snug text-slate-600 dark:text-gray-300 sm:text-[0.82rem] xl:text-sm">
                        {title}
                    </p>
                    {showChange && (
                        <span
                            className={`ml-auto shrink-0 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums sm:px-2 sm:py-1 sm:text-[11px] ${good
                                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400"
                                : "bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-400"
                                }`}
                        >
                            {up ? "↑" : "↓"} {formatChange(change ?? 0)}%
                        </span>
                    )}
                </div>
            </div>

            <p className="mt-2.5 truncate text-lg font-bold tracking-tight text-slate-900 tabular-nums dark:text-white sm:text-2xl xl:text-[1.75rem]">
                {value}
            </p>

            <div aria-hidden className="pointer-events-none -mx-1 mt-1.5 h-8 sm:h-9">
                <Sparkline values={series} stroke={t.stroke} id={id} className="h-full w-full" strokeWidth={2.5} />
            </div>
        </div>
    );
}
