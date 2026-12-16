"use client";

import { useState } from "react";
import { accountStyle } from "@/lib/finance/account-style";
import { bankStyle } from "@/lib/finance/bank-style";

const EXTENSIONS = ["svg", "png"] as const;

const SIZES = {
    xs: "h-5 w-5 text-[8px]",
    sm: "h-8 w-8 text-[11px]",
    md: "h-10 w-10 text-xs",
    lg: "h-12 w-12 text-sm",
} as const;

export function BankMark({
    name,
    type,
    size = "md",
    onlyBank = false,
}: {
    name: string;
    type?: string;
    size?: keyof typeof SIZES;
    /** Não mostra nada se o banco não for reconhecido (bom para listas). */
    onlyBank?: boolean;
}) {
    const bank = bankStyle(name, type);
    const [attempt, setAttempt] = useState(0);
    const [loaded, setLoaded] = useState(false);

    if (!bank) {
        if (onlyBank) return null;
        const { icon: Icon, bubble } = accountStyle(type ?? "other");
        return (
            <span className={`flex shrink-0 items-center justify-center rounded-full ${SIZES[size]} ${bubble}`}>
                <Icon className="h-[55%] w-[55%]" />
            </span>
        );
    }

    // Selos pequenos nunca buscam arquivo (evita dezenas de pedidos numa lista).
    const canTryLogo = size !== "xs" && attempt < EXTENSIONS.length;

    return (
        <span
            className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold ${SIZES[size]}`}
            style={{ backgroundColor: bank.color, color: bank.fg }}
        >
            {bank.initials}
            {canTryLogo && (
                // Tenta public/banks/<banco>.svg e depois .png; sem arquivo, continua o selo com a sigla.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    src={`/banks/${bank.key}.${EXTENSIONS[attempt]}`}
                    alt=""
                    onLoad={() => setLoaded(true)}
                    onError={() => setAttempt((a) => a + 1)}
                    className={`absolute inset-0 h-full w-full bg-white object-contain p-1.5 transition-opacity ${loaded ? "opacity-100" : "opacity-0"
                        }`}
                />
            )}
        </span>
    );
}