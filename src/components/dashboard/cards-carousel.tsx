import Link from "next/link";
import { ArrowRight, CreditCard, Plus } from "@/components/ui/icons";
import { BankMark } from "@/components/ui/bank-mark";
import { bankStyle, darken } from "@/lib/finance/bank-style";
import { cardGradient } from "@/lib/finance/card-style";
import { formatDateBR, shortMonthLabel } from "@/lib/finance/dates";
import { dueText, type DueTone } from "@/lib/finance/due";
import { formatBRL } from "@/lib/finance/money";
import { panelClass } from "@/lib/ui/form-styles";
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

    const href = inv ? `/cartoes/${c.cardId}?ano=${inv.year}&mes=${inv.month}` : `/cartoes/${c.cardId}`;

    // Banco reconhecido: degradê na cor da marca. Senão, o degradê padrão do cartão.
    const style = bank
        ? { backgroundImage: `linear-gradient(135deg, ${bank.color}, ${darken(bank.color, 0.4)})`, color: bank.fg }
        : undefined;

    return (
        <Link
            href={href}
            style={style}
            className={`relative block min-w-0 overflow-hidden rounded-[1.4rem] p-4 shadow-lg shadow-black/10 ring-1 ring-white/10 transition hover:-translate-y-0.5 hover:shadow-xl active:scale-[0.99] sm:p-5 ${bank ? "" : `bg-linear-to-br ${cardGradient(c.name)} text-white`
                }`}
        >
            <div aria-hidden className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-white/10" />
            <div aria-hidden className="pointer-events-none absolute -bottom-20 right-14 h-44 w-44 rounded-full bg-white/5" />
            <CreditCard
                aria-hidden
                className="pointer-events-none absolute -right-2 top-10 h-28 w-28 rotate-[-12deg] text-white/10"
                strokeWidth={1.5}
            />

            <div className="relative flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5 font-semibold">
                    {bank ? (
                        <span className="rounded-full ring-2 ring-white/40">
                            <BankMark name={c.name} size="sm" />
                        </span>
                    ) : (
                        <CreditCard className="h-5 w-5 shrink-0" />
                    )}
                    <span className="truncate">{c.name}</span>
                </div>
                {/* chip do cartão */}
                <span aria-hidden className="h-6 w-8 shrink-0 rounded-md bg-linear-to-br from-amber-200 to-amber-400 opacity-90" />
            </div>

            <p className="relative mt-4 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs font-medium opacity-90">
                {inv ? (
                    <>
                        Fatura de{" "}
                        <span className="capitalize">
                            {shortMonthLabel(inv.year, inv.month)}/{inv.year}
                        </span>
                        {due && (
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${PILL[due.tone]}`}>
                                {due.text} · {formatDateBR(inv.dueISO).slice(0, 5)}
                            </span>
                        )}
                    </>
                ) : (
                    "Fatura"
                )}
            </p>
            <div className="relative mt-1 flex items-center justify-between gap-3">
                <p className="min-w-0 truncate text-3xl font-bold tracking-tight tabular-nums">
                    {formatBRL(inv?.remaining ?? 0)}
                </p>
                {inv ? (
                    <span className="shrink-0 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-slate-900 shadow-sm sm:px-4 sm:py-2 sm:text-xs">
                        Pagar fatura
                    </span>
                ) : (
                    <span className="shrink-0 rounded-full bg-black/20 px-2.5 py-1 text-[11px] font-medium sm:text-xs">
                        Sem fatura em aberto
                    </span>
                )}
            </div>

            <div className="relative mt-4 flex items-center justify-between gap-2 border-t border-white/25 pt-3 text-xs">
                <span className="opacity-85">
                    {c.available < 0 ? "Limite excedido" : "Limite disponível"}
                </span>
                <span className="font-semibold tabular-nums">
                    {c.available < 0 ? `- ${formatBRL(Math.abs(c.available))}` : formatBRL(c.available)}
                </span>
            </div>
        </Link>
    );
}

export function CardsCarousel({ items }: { items: CardOverview[] }) {
    return (
        <section className={`${panelClass} min-w-0 animate-fade-up`}>
            <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2.5 text-base font-semibold">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-500/12 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                        <CreditCard className="h-[1.15rem] w-[1.15rem]" />
                    </span>
                    Meus cartões
                </h2>
                <Link
                    href="/cartoes"
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-600 transition hover:text-emerald-700 hover:underline dark:text-emerald-400"
                >
                    Ver todos <ArrowRight className="h-3.5 w-3.5" />
                </Link>
            </div>

            {items.length === 0 ? (
                <Link
                    href="/cartoes"
                    className="mt-4 flex flex-col items-center gap-2 rounded-2xl border border-dashed border-gray-300 p-5 text-center text-sm text-gray-500 transition hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"
                >
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                        <Plus className="h-5 w-5" />
                    </span>
                    Adicionar um cartão de crédito
                </Link>
            ) : (
                <ul className="-mx-1 mt-3 flex max-w-full snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {items.map((c) => (
                        <li key={c.cardId} className="w-full shrink-0 snap-start">
                            <CardFace c={c} />
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
