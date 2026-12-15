"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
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
        "flex h-9 w-9 items-center justify-center text-gray-600 transition hover:text-gray-900 active:scale-90 dark:text-gray-300";

    return (
        <div className="flex min-w-0 items-center gap-2">
            <div className="flex shrink-0 items-center rounded-full border border-gray-200/80 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
                <Link href={href(year - 1, month)} className={arrow} aria-label="Ano anterior">
                    <ChevronLeft className="h-4 w-4" />
                </Link>
                <span className="min-w-10 text-center text-sm font-bold tabular-nums">{year}</span>
                <Link href={href(year + 1, month)} className={arrow} aria-label="Próximo ano">
                    <ChevronRight className="h-4 w-4" />
                </Link>
            </div>

            <div className="-mr-4 flex min-w-0 flex-1 gap-1.5 overflow-x-auto pr-4 scrollbar-none md:-mr-8 md:pr-8 lg:mr-0 lg:pr-0">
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
                                ? "bg-green-600 text-white shadow-sm"
                                : "text-gray-600 hover:bg-gray-200/60 dark:text-gray-400 dark:hover:bg-gray-800"
                                }`}
                        >
                            {shortMonthLabel(year, m)}
                            {mark && (
                                <span
                                    className={`absolute left-1/2 top-0.5 h-1.5 w-1.5 -translate-x-1/2 rounded-full ${selected ? "bg-white" : mark === "open" ? "bg-amber-500" : "bg-green-500"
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