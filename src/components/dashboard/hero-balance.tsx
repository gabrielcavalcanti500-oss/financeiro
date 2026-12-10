import Link from "next/link";
import { ArrowLeftRight, FileText, Plus, TrendingDown, TrendingUp } from "lucide-react";
import { Sparkline } from "@/components/ui/sparkline";
import { formatBRL } from "@/lib/finance/money";

const ACTION =
    "flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-2 text-xs font-semibold text-white ring-1 ring-white/15 backdrop-blur transition hover:bg-white/20 active:scale-95";

export function HeroBalance({
    balance,
    result,
    series,
}: {
    balance: number;
    result: number;
    series: number[];
}) {
    const positive = result >= 0;
    const Icon = positive ? TrendingUp : TrendingDown;

    return (
        <section className="animate-fade-up relative overflow-hidden rounded-3xl bg-linear-to-br from-gray-900 via-gray-900 to-green-950 p-5 text-white shadow-xl shadow-black/10 ring-1 ring-white/5 sm:p-6">
            {/* Linha de evolução do saldo (últimos meses) */}
            <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 opacity-80 sm:left-1/3 sm:h-4/5">
                <Sparkline values={series} stroke="#4ade80" id="hero-balance" className="h-full w-full" strokeWidth={2.5} />
            </div>

            <div className="relative">
                <p className="text-sm font-medium text-gray-400">Saldo total</p>
                <p className="mt-1 text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">{formatBRL(balance)}</p>

                <div
                    className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${positive ? "bg-green-500/15 text-green-300" : "bg-red-500/20 text-red-300"
                        }`}
                >
                    <Icon className="h-3.5 w-3.5" />
                    <span className="tabular-nums">
                        {positive ? "+" : "−"}
                        {formatBRL(Math.abs(result))}
                    </span>
                    <span className="font-medium opacity-80">no mês</span>
                </div>

                <div className="mt-7 flex flex-wrap gap-2">
                    <Link href="/lancamentos/novo" className={ACTION}>
                        <Plus className="h-4 w-4" />
                        Adicionar
                    </Link>
                    <Link href="/lancamentos/novo?tipo=transfer" className={ACTION}>
                        <ArrowLeftRight className="h-4 w-4" />
                        Transferir
                    </Link>
                    <Link href="/lancamentos" className={ACTION}>
                        <FileText className="h-4 w-4" />
                        Extrato
                    </Link>
                </div>
            </div>
        </section>
    );
}