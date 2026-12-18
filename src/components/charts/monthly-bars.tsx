"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatBRL } from "@/lib/finance/money";

export type MonthlyPoint = { label: string; receitas: number; despesas: number };

/** Legenda própria para manter a ordem fixa (Receitas primeiro, Despesas depois). */
function ChartLegend() {
  return (
    <ul className="flex items-center justify-center gap-5 pt-2 text-xs text-slate-600 dark:text-slate-300">
      <li className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
        Receitas
      </li>
      <li className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
        Despesas
      </li>
    </ul>
  );
}

function formatTick(value: number | string): string {
  const n = Number(value);
  if (!Number.isFinite(n) || n === 0) return "0";
  const abs = Math.abs(n);
  if (abs >= 1000) {
    return `${(n / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}k`;
  }
  return n.toLocaleString("pt-BR");
}

export function MonthlyBars({ data }: { data: MonthlyPoint[] }) {
  return (
    <div className="h-52 sm:h-56">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barGap={4} barCategoryGap="26%">
          <CartesianGrid vertical={false} stroke="#0f172a12" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#64748b", fontSize: 11 }}
            dy={6}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#94a3b8", fontSize: 11 }}
            width={44}
            tickCount={4}
            tickFormatter={formatTick}
          />
          <Tooltip
            formatter={(value) => formatBRL(Number(value))}
            cursor={{ fill: "#10b9810d" }}
            contentStyle={{
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              boxShadow: "0 12px 30px -18px rgba(15,23,42,0.35)",
              fontSize: 12,
            }}
          />
          <Legend verticalAlign="bottom" align="center" content={<ChartLegend />} />
          <Bar dataKey="receitas" name="Receitas" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={14} isAnimationActive={false} />
          <Bar dataKey="despesas" name="Despesas" fill="#f43f5e" radius={[6, 6, 0, 0]} maxBarSize={14} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
