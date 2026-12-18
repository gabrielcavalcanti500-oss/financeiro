"use client";

import { useState } from "react";
import { accountStyle } from "@/lib/finance/account-style";
import { bankStyle } from "@/lib/finance/bank-style";

const EXTENSIONS = ["png", "svg"] as const;

const SIZES = {
    xs: "h-5 w-5 text-[8px]",
    sm: "h-8 w-8 text-[11px]",
    md: "h-10 w-10 text-xs",
    lg: "h-12 w-12 text-sm",
} as const;

const LOGO_PADDING = {
    xs: "p-0.5",
    sm: "p-1",
    md: "p-1.5",
    lg: "p-1.5",
} as const;

export function BankMark({
    name,
    type,
    size = "md",
    onlyBank = false,
    solid = false,
}: {
    name: string;
    type?: string;
    size?: keyof typeof SIZES;
    /** Não mostra nada se o banco não for reconhecido (bom para listas). */
    onlyBank?: boolean;
    /** Selo colorido com ícone branco para contas sem banco reconhecido. */
    solid?: boolean;
}) {
    const bank = bankStyle(name, type);
    const [attempt, setAttempt] = useState(0);

    if (!bank) {
        if (onlyBank) return null;
        const { icon: Icon, bubble, solid: solidBubble } = accountStyle(type ?? "other");
        return (
            <span className={`flex shrink-0 items-center justify-center rounded-full ${SIZES[size]} ${solid ? solidBubble : bubble}`}>
                <Icon className="h-[55%] w-[55%]" />
            </span>
        );
    }

    const canTryLogo = attempt < EXTENSIONS.length;

    return (
        <span
            className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold ${SIZES[size]}`}
            style={{ backgroundColor: bank.color, color: bank.fg }}
        >
            {bank.initials}
            {canTryLogo && (
                // Tenta public/banks/<banco>.png e depois .svg; sem arquivo, continua o selo com a sigla.
                // A imagem fica visível desde o primeiro render (sem esperar onLoad) para não piscar o selo.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    key={EXTENSIONS[attempt]}
                    src={`/banks/${bank.key}.${EXTENSIONS[attempt]}`}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    onError={() => setAttempt((a) => a + 1)}
                    className={`absolute inset-0 h-full w-full bg-white object-contain ${LOGO_PADDING[size]}`}
                />
            )}
        </span>
    );
}
