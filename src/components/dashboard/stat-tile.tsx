import type { LucideIcon } from "@/components/ui/icons";
import { Sparkline } from "@/components/ui/sparkline";
import { percentChange } from "@/lib/finance/money";

const TONES = {
    income: {
        bubble: "bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
        glow: "from-emerald-300/25",
        stroke: "#10c47c",
    },
    expense: {
        bubble: "bg-rose-500/12 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300",
        glow: "from-rose-300/25",
        stroke: "#fb7185",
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
        <div className="animate-fade-up group relative flex min-w-0 flex-col overflow-hidden rounded-[1.75rem] border border-brand-950/[0.06] bg-white/85 p-3.5 shadow-[0_24px_60px_-38px_rgba(15,50,95,0.45)] backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_30px_65px_-36px_rgba(15,50,95,0.55)] dark:border-white/[0.07] dark:bg-gray-900/80 sm:p-4 xl:p-5">
            <div
                aria-hidden
                className={`pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-linear-to-br ${t.glow} to-transparent blur-2xl`}
            />
            <div className="relative flex items-start gap-2 sm:gap-2.5">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-10 sm:w-10 ${t.bubble}`}>
                    <Icon className="h-4.5 w-4.5 sm:h-5 sm:w-5" strokeWidth={2.4} />
                </span>
                {/* Título e badge quebram linha em telas estreitas sem cortar o texto. */}
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-1">
                    <p className="min-w-0 text-xs font-semibold leading-snug text-slate-600 dark:text-gray-300 sm:text-[0.82rem] xl:text-sm">
                        {title}
                    </p>
                    {showChange && (
                        <span
                            className={`ml-auto shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums sm:py-1 sm:text-[11px] ${
                                good
                                    ? "bg-brand-500/12 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300"
                                    : "bg-rose-500/12 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300"
                            }`}
                        >
                            {up ? "↑" : "↓"} {formatChange(change ?? 0)}%
                        </span>
                    )}
                </div>
            </div>

            <p className="relative mt-3 truncate text-lg font-extrabold tracking-tight text-slate-900 tabular-nums dark:text-white sm:text-2xl xl:text-[1.7rem]">
                {value}
            </p>

            <div aria-hidden className="pointer-events-none relative -mx-1 mt-1.5 h-8 sm:h-9">
                <Sparkline values={series} stroke={t.stroke} id={id} className="h-full w-full" strokeWidth={2.5} />
            </div>
        </div>
    );
}
