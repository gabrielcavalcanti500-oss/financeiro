"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatBRL, sumMoney } from "@/lib/finance/money";

export type DonutDatum = { name: string; value: number; color: string };

export function CategoryDonut({ data }: { data: DonutDatum[] }) {
    // Ordena do maior para o menor e agrupa a cauda em "Outras" para a legenda caber ao lado.
    const sorted = [...data].sort((a, b) => b.value - a.value);
    const chartData: DonutDatum[] =
        sorted.length > 5
            ? [
                ...sorted.slice(0, 4),
                {
                    name: "Outras",
                    value: sumMoney(sorted.slice(4).map((d) => d.value)),
                    color: "#94a3b8",
                },
            ]
            : sorted;

    const total = sumMoney(chartData.map((d) => d.value));
    const totalCents = Math.round(total * 100);

    return (
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-4">
            <div className="relative h-36 w-36 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={chartData}
                            dataKey="value"
                            nameKey="name"
                            innerRadius="66%"
                            outerRadius="100%"
                            paddingAngle={3}
                            cornerRadius={8}
                            startAngle={90}
                            endAngle={-270}
                            stroke="none"
                            isAnimationActive={false}
                        >
                            {chartData.map((d) => (
                                <Cell key={d.name} fill={d.color} />
                            ))}
                        </Pie>
                        <Tooltip formatter={(value) => formatBRL(Number(value))} />
                    </PieChart>
                </ResponsiveContainer>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <p className="text-sm font-bold leading-tight tabular-nums">{formatBRL(total)}</p>
                    <p className="text-[11px] font-medium text-gray-500">Total</p>
                </div>
            </div>

            <ul className="min-w-0 flex-1 space-y-2">
                {chartData.map((d) => {
                    const percent = totalCents > 0 ? (Math.round(d.value * 100) / totalCents) * 100 : 0;
                    return (
                        <li key={d.name} className="flex items-center gap-2 text-xs">
                            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: d.color }} />
                            <span className="min-w-0 flex-1 truncate font-medium text-slate-700 dark:text-gray-300">
                                {d.name}
                            </span>
                            <span className="shrink-0 text-[11px] tabular-nums text-gray-500 dark:text-gray-400">
                                {formatBRL(d.value)} · {percent.toFixed(0)}%
                            </span>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
