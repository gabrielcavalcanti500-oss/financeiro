import { CreditCard } from "@/components/ui/icons";
import { BankMark } from "@/components/ui/bank-mark";
import { bankStyle, darken } from "@/lib/finance/bank-style";
import type { NextInvoice } from "@/lib/finance/card-invoices";
import { cardGradient } from "@/lib/finance/card-style";
import { shortMonthLabel } from "@/lib/finance/dates";
import { dueText, type DueTone } from "@/lib/finance/due";
import { formatBRL } from "@/lib/finance/money";

const PILL: Record<DueTone, string> = {
    red: "bg-rose-500 text-white shadow-[0_8px_18px_-10px_rgba(225,29,72,0.9)]",
    amber: "bg-amber-300 text-amber-950",
    gray: "bg-black/25",
};

export function CardFace({
    name,
    closingDay,
    dueDay,
    limit,
    used,
    available,
    invoice,
}: {
    name: string;
    closingDay: number;
    dueDay: number;
    limit: number;
    used: number;
    available: number;
    invoice: NextInvoice | null;
}) {
    const bank = bankStyle(name);
    const due = invoice ? dueText(invoice.daysLeft, "expense") : null;

    const limitCents = Math.round(limit * 100);
    const usedCents = Math.round(used * 100);
    const percent = limitCents > 0 ? (usedCents / limitCents) * 100 : 0;

    // Banco reconhecido: degradê na cor da marca. Senão, o degradê padrão do cartão.
    const style = bank
        ? { backgroundImage: `linear-gradient(135deg, ${bank.color}, ${darken(bank.color, 0.42)})`, color: bank.fg }
        : undefined;

    return (
        <div
            style={style}
            className={`relative flex h-56 flex-col justify-between overflow-hidden rounded-[1.9rem] p-5 shadow-[0_26px_55px_-24px_rgba(12,22,42,0.7)] ring-1 ring-white/15 ${bank ? "" : `bg-linear-to-br ${cardGradient(name)} text-white`
                }`}
        >
            {/* Brilho e profundidade */}
            <div aria-hidden className="pointer-events-none absolute inset-0 bg-linear-to-br from-white/15 via-transparent to-black/25" />
            <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-white/15 blur-2xl" />
            <div aria-hidden className="pointer-events-none absolute -bottom-24 -left-12 h-48 w-48 rounded-full bg-black/25 blur-2xl" />
            <div aria-hidden className="pointer-events-none absolute -left-20 top-0 h-full w-32 -skew-x-12 bg-white/[0.07]" />

            {/* Faixa de cima: é a parte que aparece quando os cartões estão empilhados */}
            <div className="relative flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                    {bank ? (
                        <span className="rounded-full shadow-[0_8px_18px_-8px_rgba(0,0,0,0.6)] ring-2 ring-white/55">
                            <BankMark name={name} size="md" />
                        </span>
                    ) : (
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/20 ring-1 ring-white/25">
                            <CreditCard className="h-5 w-5" />
                        </span>
                    )}
                    <div className="min-w-0">
                        <p className="truncate text-[13.5px] font-bold leading-tight tracking-tight">{name}</p>
                        <p className="mt-1 truncate text-[10px] font-semibold uppercase tracking-[0.1em] opacity-70">
                            Fecha {closingDay} · Vence {dueDay}
                        </p>
                    </div>
                </div>

                <div className="shrink-0 text-right">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] opacity-65">
                        {invoice ? (
                            <>Fatura de {shortMonthLabel(invoice.year, invoice.month)}</>
                        ) : (
                            "Fatura"
                        )}
                    </p>
                    <p className="mt-0.5 text-[1.3rem] font-extrabold leading-none tracking-tight tabular-nums">
                        {formatBRL(invoice?.remaining ?? 0)}
                    </p>
                </div>
            </div>

            <div className="relative flex items-center gap-3">
                {/* chip do cartão */}
                <span
                    aria-hidden
                    className="relative h-7 w-10 shrink-0 overflow-hidden rounded-lg bg-linear-to-br from-amber-100 via-amber-300 to-amber-500 shadow-[inset_0_0_0_1px_rgba(120,53,15,0.18),0_2px_4px_rgba(0,0,0,0.15)]"
                >
                    <span className="absolute inset-x-1.5 top-1/2 h-px -translate-y-1/2 bg-amber-900/25" />
                    <span className="absolute inset-y-1.5 left-1/2 w-px -translate-x-1/2 bg-amber-900/25" />
                </span>
                {/* aproximação (contactless) */}
                <svg
                    aria-hidden
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    className="h-5 w-5 opacity-65"
                >
                    <path d="M8.5 8.5a5 5 0 0 1 0 7" />
                    <path d="M11.5 6a8.5 8.5 0 0 1 0 12" />
                    <path d="M14.5 3.5a12 12 0 0 1 0 17" />
                </svg>

                {invoice && due ? (
                    <span className={`ml-auto rounded-full px-2.5 py-1 text-[11px] font-bold backdrop-blur-sm ${PILL[due.tone]}`}>
                        {due.text}
                    </span>
                ) : (
                    <span className="ml-auto rounded-full bg-black/25 px-2.5 py-1 text-[11px] font-bold backdrop-blur-sm">
                        Sem fatura em aberto
                    </span>
                )}
            </div>

            <div className="relative">
                <div className="h-1.5 overflow-hidden rounded-full bg-current/20">
                    <div
                        className="h-full rounded-full bg-current"
                        style={{ width: `${Math.min(Math.max(percent, 0), 100)}%` }}
                    />
                </div>
                <div className="mt-2 flex items-center justify-between gap-2 text-[11.5px] font-medium opacity-85">
                    <span>Usado {formatBRL(used)}</span>
                    {available < 0 ? (
                        <span className="font-bold">Limite excedido em {formatBRL(Math.abs(available))}</span>
                    ) : (
                        <span>Disponível {formatBRL(available)}</span>
                    )}
                </div>
            </div>
        </div>
    );
}
