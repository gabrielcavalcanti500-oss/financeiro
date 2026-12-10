import Link from "next/link";
import { CreditCard, Plus } from "lucide-react";
import { bankStyle, darken } from "@/lib/finance/bank-style";
import { cardGradient } from "@/lib/finance/card-style";
import { formatDateBR, shortMonthLabel } from "@/lib/finance/dates";
import { dueText, type DueTone } from "@/lib/finance/due";
import { formatBRL } from "@/lib/finance/money";
import type { CardOverview } from "./cards-overview";

const PILL: Record<DueTone, string> = {
    red: "bg-red-500 text-white",
    amber: "bg-amber-300 text-amber-950",
    gray: "bg-black/20",
};

function CardFace({ c }: { c: CardOverview }) {
    const bank = bankStyle(c.name);
    const inv = c.nextInvoice;
    const due = inv ? dueText(inv.daysLeft, "expense") : null;

    const limitCents = Math.round(c.creditLimit * 100);
    const usedCents = Math.round(c.used * 100);
    const percent = limitCents > 0 ? (usedCents / limitCents) * 100 : 0;

    const href = inv ? `/cartoes/${c.cardId}?ano=${inv.year}&mes=${inv.month}` : `/cartoes/${c.cardId}`;

    // Banco reconhecido: degradê na cor da marca. Senão, o degradê padrão do cartão.
    const style = bank
        ? { backgroundImage: `linear-gradient(135deg, ${bank.color}, ${darken(bank.color, 0.4)})`, color: bank.fg }
        : undefined;

    return (
        <Link
            href={href}
            style={style}
            className={`relative block overflow-hidden rounded-3xl p-5 shadow-lg shadow-black/10 transition active:scale-[0.99] ${bank ? "" : `bg-linear-to-br ${cardGradient(c.name)} text-white`
                }`}
        >
            <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
            <div aria-hidden className="pointer-events-none absolute -bottom-16 right-10 h-40 w-40 rounded-full bg-white/5" />

            <div className="relative flex items-center justify-between gap-3">
                <p className="flex min-w-0 items-center gap-2 font-semibold">
                    <CreditCard className="h-5 w-5 shrink-0" />
                    <span className="truncate">{c.name}</span>
                </p>
                {/* chip do cartão */}
                <span aria-hidden className="h-6 w-8 shrink-0 rounded-md bg-linear-to-br from-amber-200 to-amber-400 opacity-90" />
            </div>

            <p className="relative mt-5 text-xs font-medium opacity-75">
                {inv ? (
                    <>
                        Fatura de <span className="capitalize">{shortMonthLabel(inv.year, inv.month)}</span>
                    </>
                ) : (
                    "Fatura"
                )}
            </p>
            <p className="relative mt-0.5 text-3xl font-bold tracking-tight tabular-nums">
                {formatBRL(inv?.remaining ?? 0)}
            </p>

            <div className="relative mt-3 flex flex-wrap items-center gap-2 text-xs">
                {inv && due ? (
                    <span className={`rounded-full px-2.5 py-1 font-medium ${PILL[due.tone]}`}>
                        {due.text} · {formatDateBR(inv.dueISO).slice(0, 5)}
                    </span>
                ) : (
                    <span className="rounded-full bg-black/20 px-2.5 py-1 font-medium">Sem fatura em aberto</span>
                )}
                {inv && (
                    <span className="ml-auto rounded-full bg-white/90 px-3 py-1 font-semibold text-gray-900">Pagar fatura</span>
                )}
            </div>

            <div className="relative mt-4 h-1.5 overflow-hidden rounded-full bg-current/20">
                <div className="h-full rounded-full bg-current" style={{ width: `${Math.min(Math.max(percent, 0), 100)}%` }} />
            </div>
            <div className="relative mt-1.5 flex justify-between text-xs opacity-80">
                <span>Usado {formatBRL(c.used)}</span>
                {c.available < 0 ? (
                    <span className="font-semibold">Limite excedido em {formatBRL(Math.abs(c.available))}</span>
                ) : (
                    <span>Disponível {formatBRL(c.available)}</span>
                )}
            </div>
        </Link>
    );
}

export function CardsCarousel({ items }: { items: CardOverview[] }) {
    return (
        <section>
            <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Meus cartões</h2>
                <Link href="/cartoes" className="text-sm font-medium text-green-600 hover:underline">
                    Ver todos
                </Link>
            </div>

            {items.length === 0 ? (
                <Link
                    href="/cartoes"
                    className="mt-3 flex flex-col items-center gap-2 rounded-3xl border border-dashed border-gray-300 p-6 text-center text-sm text-gray-500 transition hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-800"
                >
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400">
                        <Plus className="h-5 w-5" />
                    </span>
                    Adicionar um cartão de crédito
                </Link>
            ) : (
                <ul className="-mx-4 mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 scrollbar-none md:mx-0 md:px-0">
                    {items.map((c) => (
                        <li
                            key={c.cardId}
                            className="animate-fade-up w-[88%] max-w-sm shrink-0 snap-start only:w-full only:max-w-none"
                        >
                            <CardFace c={c} />
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}