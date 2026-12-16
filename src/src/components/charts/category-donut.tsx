"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatBRL, sumMoney } from "@/lib/finance/money";

export type DonutDatum = { name: string; value: number; color: string };

export function CategoryDonut({ data }: { data: DonutDatum[] }) {
    const total = sumMoney(data.map((d) => d.value));
    const totalCents = Math.round(total * 100);

    return (
        <div>
            <div className="relative mx-auto h-52 w-52">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={data}
                            dataKey="value"
                            nameKey="name"
                            innerRadius="68%"
                            outerRadius="100%"
                            paddingAngle={2}
                            cornerRadius={6}
                            stroke="none"
                        >
                            {data.map((d) => (
                                <Cell key={d.name} fill={d.color} />
                            ))}
                        </Pie>
                        <Tooltip formatter={(value) => formatBRL(Number(value))} />
                    </PieChart>
                </ResponsiveContainer>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <p className="text-xs font-medium text-gray-500">Total</p>
                    <p className="text-base font-bold tabular-nums">{formatBRL(total)}</p>
                </div>
            </div>

            <ul className="mt-4 flex flex-wrap justify-center gap-2">
                {data.map((d) => {
                    const percent = totalCents > 0 ? (Math.round(d.value * 100) / totalCents) * 100 : 0;
                    return (
                        <li
                            key={d.name}
                            className="flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium dark:border-gray-700 dark:bg-gray-900"
                        >
                            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: d.color }} />
                            {d.name}
                            <span className="text-gray-500">{percent.toFixed(0)}%</span>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}