import { CreditCard } from "lucide-react";
import { BankMark } from "@/components/ui/bank-mark";
import { bankStyle, darken } from "@/lib/finance/bank-style";
import type { NextInvoice } from "@/lib/finance/card-invoices";
import { cardGradient } from "@/lib/finance/card-style";
import { shortMonthLabel } from "@/lib/finance/dates";
import { dueText, type DueTone } from "@/lib/finance/due";
import { formatBRL } from "@/lib/finance/money";

const PILL: Record<DueTone, string> = {
    red: "bg-red-500 text-white",
    amber: "bg-amber-300 text-amber-950",
    gray: "bg-black/20",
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
        ? { backgroundImage: `linear-gradient(135deg, ${bank.color}, ${darken(bank.color, 0.4)})`, color: bank.fg }
        : undefined;

    return (
        <div
            style={style}
            className={`relative flex h-52 flex-col justify-between overflow-hidden rounded-3xl p-4 shadow-lg shadow-black/15 ring-1 ring-black/10 ${bank ? "" : `bg-linear-to-br ${cardGradient(name)} text-white`
                }`}
        >
            <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
            <div aria-hidden className="pointer-events-none absolute -bottom-16 right-10 h-40 w-40 rounded-full bg-white/5" />

            {/* Faixa de cima: é a parte que aparece quando os cartões estão empilhados */}
            <div className="relative flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                    {bank ? (
                        <span className="rounded-full ring-2 ring-white/40">
                            <BankMark name={name} size="sm" />
                        </span>
                    ) : (
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20">
                            <CreditCard className="h-4.5 w-4.5" />
                        </span>
                    )}
                    <p className="truncate font-semibold">{name}</p>
                </div>

                <div className="shrink-0 text-right">
                    <p className="text-[11px] font-medium opacity-75">
                        {invoice ? (
                            <>
                                Fatura de <span className="capitalize">{shortMonthLabel(invoice.year, invoice.month)}</span>
                            </>
                        ) : (
                            "Fatura"
                        )}
                    </p>
                    <p className="text-xl font-bold leading-tight tracking-tight tabular-nums">
                        {formatBRL(invoice?.remaining ?? 0)}
                    </p>
                </div>
            </div>

            <div className="relative flex flex-wrap items-center gap-2 text-xs">
                {/* chip do cartão */}
                <span aria-hidden className="h-6 w-8 shrink-0 rounded-md bg-linear-to-br from-amber-200 to-amber-400 opacity-90" />
                {invoice && due ? (
                    <span className={`rounded-full px-2.5 py-1 font-medium ${PILL[due.tone]}`}>{due.text}</span>
                ) : (
                    <span className="rounded-full bg-black/20 px-2.5 py-1 font-medium">Sem fatura em aberto</span>
                )}
                <span className="ml-auto opacity-75">
                    Fecha dia {closingDay} · Vence dia {dueDay}
                </span>
            </div>

            <div className="relative">
                <div className="h-1.5 overflow-hidden rounded-full bg-current/20">
                    <div className="h-full rounded-full bg-current" style={{ width: `${Math.min(Math.max(percent, 0), 100)}%` }} />
                </div>
                <div className="mt-1.5 flex justify-between text-xs opacity-80">
                    <span>Usado {formatBRL(used)}</span>
                    {available < 0 ? (
                        <span className="font-semibold">Limite excedido em {formatBRL(Math.abs(available))}</span>
                    ) : (
                        <span>Disponível {formatBRL(available)}</span>
                    )}
                </div>
            </div>
        </div>
    );
}