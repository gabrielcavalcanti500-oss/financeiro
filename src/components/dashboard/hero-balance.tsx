import Image from "next/image";
import Link from "next/link";
import logo from "@/assets/logo.png";
import { ArrowLeftRight, FileText, Plus, TrendingDown, TrendingUp } from "@/components/ui/icons";
import { formatBRL } from "@/lib/finance/money";

const ACTION =
    "flex items-center gap-1.5 rounded-full border border-white/10 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur transition hover:bg-white/20 active:scale-95";
const PRIMARY_ACTION =
    "flex items-center gap-1.5 rounded-full bg-linear-to-r from-[#169ff0] to-[#10c47c] px-4 py-2.5 text-xs font-bold text-white shadow-[0_12px_26px_-12px_rgba(22,159,240,0.9)] transition hover:brightness-110 active:scale-95";

type Pt = [number, number];

function chartPoints(values: number[], w: number, h: number, pad: number): Pt[] {
    const data = values.length >= 2 ? values : values.length === 1 ? [values[0], values[0]] : [0, 0];
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min;
    return data.map((v, i) => [
        pad + (i / (data.length - 1)) * (w - pad * 2),
        range === 0 ? h / 2 : h - pad - ((v - min) / range) * (h - pad * 2),
    ]);
}

function smoothPath(pts: Pt[]): string {
    let d = `M ${pts[0][0]} ${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i - 1] ?? pts[i];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const p3 = pts[i + 2] ?? p2;
        const c1x = p1[0] + (p2[0] - p0[0]) / 6;
        const c1y = p1[1] + (p2[1] - p0[1]) / 6;
        const c2x = p2[0] - (p3[0] - p1[0]) / 6;
        const c2y = p2[1] - (p3[1] - p1[1]) / 6;
        d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2[0]} ${p2[1]}`;
    }
    return d;
}

function BalanceChart({ values }: { values: number[] }) {
    const W = 320;
    const H = 140;
    const PAD = 12;
    const pts = chartPoints(values, W, H, PAD);
    const line = smoothPath(pts);
    const area = `${line} L ${pts[pts.length - 1][0]} ${H} L ${pts[0][0]} ${H} Z`;

    return (
        <div className="relative h-full w-full">
            {/* Linhas verticais discretas */}
            <div aria-hidden className="absolute inset-0 flex justify-between opacity-[0.1]">
                {Array.from({ length: 6 }).map((_, i) => (
                    <span key={i} className="w-px bg-white" />
                ))}
            </div>
            <svg
                viewBox={`0 0 ${W} ${H}`}
                preserveAspectRatio="none"
                aria-hidden
                className="absolute inset-0 h-full w-full"
            >
                <defs>
                    <linearGradient id="hero-balance" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#7cc9ff" stopOpacity="0.45" />
                        <stop offset="100%" stopColor="#10c47c" stopOpacity="0" />
                    </linearGradient>
                </defs>
                <path d={area} fill="url(#hero-balance)" />
                <path
                    d={line}
                    fill="none"
                    stroke="#7cc9ff"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                />
            </svg>
            {/* Pontos brancos (em HTML para não distorcer no SVG esticado) */}
            {pts.map(([x, y], i) => (
                <span
                    key={i}
                    aria-hidden
                    className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#169ff0] bg-white shadow-[0_0_0_4px_rgba(124,201,255,0.2)]"
                    style={{ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` }}
                />
            ))}
        </div>
    );
}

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
        <section
            className="animate-fade-up relative overflow-hidden rounded-[2rem] p-5 text-white shadow-[0_30px_65px_-30px_rgba(12,22,42,0.75)] ring-1 ring-white/10 sm:p-7"
            style={{ backgroundImage: "linear-gradient(130deg, #111d35 0%, #162b4d 48%, #0b4f5c 100%)" }}
        >
            {/* Ondas de luz azul e verde como no ícone */}
            <div aria-hidden className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full bg-[#169ff0]/35 blur-3xl" />
            <div aria-hidden className="pointer-events-none absolute -bottom-36 left-1/4 h-72 w-72 rounded-full bg-[#10c47c]/25 blur-3xl" />
            <div aria-hidden className="pointer-events-none absolute -left-20 bottom-[-40%] h-[120%] w-[45%] rounded-[50%] border border-white/10 bg-white/[0.03]" />
            <div
                aria-hidden
                className="pointer-events-none absolute right-[-6%] top-[-35%] h-[130%] w-[55%] rounded-[50%] border border-white/10 bg-white/[0.03]"
            />

            {/* Evolução do saldo (últimos meses) no canto direito */}
            <div aria-hidden className="pointer-events-none absolute inset-y-4 right-2 hidden w-[46%] min-[1400px]:block">
                <BalanceChart values={series} />
            </div>

            <div className="relative flex flex-col">
                <div className="flex items-start gap-4 min-[1400px]:pr-[45%]">
                    <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[1.35rem] bg-white/95 p-1 shadow-[0_16px_30px_-16px_rgba(0,0,0,0.6)] ring-1 ring-white sm:h-[4.5rem] sm:w-[4.5rem]">
                        <Image
                            src={logo}
                            alt=""
                            width={144}
                            height={144}
                            unoptimized
                            loading="eager"
                            className="h-full w-full object-contain"
                        />
                    </span>
                    <div className="min-w-0 pt-0.5">
                        <p className="text-sm font-semibold text-sky-100/75">Saldo total</p>
                        <p className="mt-0.5 truncate text-3xl font-extrabold tracking-tight tabular-nums sm:text-[2.15rem]">
                            {formatBRL(balance)}
                        </p>
                        <div
                            className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
                                positive
                                    ? "bg-emerald-400/15 text-emerald-200"
                                    : "bg-rose-500/20 text-rose-200"
                            }`}
                        >
                            <Icon className="h-3.5 w-3.5" strokeWidth={2.5} />
                            <span className="tabular-nums">
                                {positive ? "+" : "−"}
                                {formatBRL(Math.abs(result))}
                            </span>
                            <span className="font-medium text-sky-100/65">no mês</span>
                        </div>
                    </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-2">
                    <Link href="/lancamentos/novo" className={PRIMARY_ACTION}>
                        <Plus className="h-4 w-4" strokeWidth={2.5} />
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
