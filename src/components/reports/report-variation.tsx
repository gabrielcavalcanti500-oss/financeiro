import { percentChange } from "@/lib/finance/money";

/** Variação percentual em relação ao período anterior (texto curto para os cards). */
export function Variation({
  current,
  previous,
  goodWhenUp,
  periodLabel = "mês anterior",
}: {
  current: number;
  previous: number;
  goodWhenUp: boolean;
  periodLabel?: string;
}) {
  const change = percentChange(current, previous);
  if (change === null) {
    return <p className="mt-1 text-xs text-gray-500">Sem comparação com o {periodLabel}</p>;
  }
  if (Math.round(change) === 0) {
    return <p className="mt-1 text-xs text-gray-500">Igual ao {periodLabel}</p>;
  }
  const up = change > 0;
  const good = up === goodWhenUp;
  return (
    <p className={`mt-1 text-xs font-medium ${good ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
      {up ? "▲" : "▼"} {Math.abs(change).toFixed(0)}% vs {periodLabel}
    </p>
  );
}
