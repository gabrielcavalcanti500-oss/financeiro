"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "@/components/ui/icons";
import { shortMonthLabel } from "@/lib/finance/dates";

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

export function InvoiceStrip({
    cardId,
    year,
    month,
    marks,
}: {
    cardId: string;
    year: number;
    month: number;
    /** Mês (1 a 12) -> "open" (fatura com valor a pagar) ou "paid" (fatura paga). */
    marks: Record<number, "open" | "paid">;
}) {
    const selectedRef = useRef<HTMLAnchorElement>(null);

    // Leva o mês escolhido para o meio da faixa.
    useEffect(() => {
        selectedRef.current?.scrollIntoView({ inline: "center", block: "nearest" });
    }, [year, month]);

    const href = (y: number, m: number) => `/cartoes/${cardId}?ano=${y}&mes=${m}`;
    const arrow =
        "flex h-9 w-8 items-center justify-center rounded-full text-slate-500 transition hover:bg-brand-50 hover:text-brand-600 active:scale-90 dark:text-gray-300 dark:hover:bg-white/[0.06] dark:hover:text-brand-300";

    return (
        <div className="flex min-w-0 items-center gap-2">
            <div className="flex shrink-0 items-center rounded-full border border-brand-950/[0.06] bg-white/85 p-0.5 shadow-[0_18px_40px_-28px_rgba(15,50,95,0.55)] backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.04]">
                <Link href={href(year - 1, month)} className={arrow} aria-label="Ano anterior">
                    <ChevronLeft className="h-4 w-4" />
                </Link>
                <span className="min-w-10 text-center text-sm font-bold tabular-nums">{year}</span>
                <Link href={href(year + 1, month)} className={arrow} aria-label="Próximo ano">
                    <ChevronRight className="h-4 w-4" />
                </Link>
            </div>

            <div className="flex min-w-0 flex-1 gap-1 overflow-x-auto py-0.5 scrollbar-none">
                {MONTHS.map((m) => {
                    const selected = m === month;
                    const mark = marks[m];
                    return (
                        <Link
                            key={m}
                            ref={selected ? selectedRef : undefined}
                            href={href(year, m)}
                            aria-current={selected ? "page" : undefined}
                            className={`relative shrink-0 rounded-full px-3.5 py-2 text-sm font-semibold capitalize transition active:scale-95 ${selected
                                ? "bg-linear-to-r from-brand-600 to-emerald-600 text-white shadow-[0_10px_20px_-12px_rgba(11,134,212,0.9)]"
                                : "text-slate-500 hover:bg-white/80 hover:text-brand-700 dark:text-gray-400 dark:hover:bg-white/[0.06] dark:hover:text-brand-300"
                                }`}
                        >
                            {shortMonthLabel(year, m)}
                            {mark && (
                                <span
                                    className={`absolute left-1/2 top-0.5 h-1.5 w-1.5 -translate-x-1/2 rounded-full ${selected ? "bg-white" : mark === "open" ? "bg-amber-400" : "bg-emerald-500"
                                        }`}
                                />
                            )}
                        </Link>
                    );
                })}
            </div>
        </div>
    );
}
