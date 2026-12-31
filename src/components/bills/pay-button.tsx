"use client";

import { useTransition } from "react";
import { Check, LoaderCircle } from "@/components/ui/icons";
import { setTransactionPaid } from "@/app/(dashboard)/a-pagar/actions";

export function PayButton({
    id,
    type,
    onPaid,
}: {
    id: string;
    type: "income" | "expense";
    onPaid?: () => void;
}) {
    const [pending, startTransition] = useTransition();
    const label = type === "income" ? "Receber" : "Pagar";

    function handleClick() {
        startTransition(async () => {
            const result = await setTransactionPaid(id, true);
            if (result.error) window.alert(result.error);
            else onPaid?.();
        });
    }

    return (
        <button
            type="button"
            onClick={handleClick}
            disabled={pending}
            aria-label={label}
            className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-full bg-linear-to-br from-emerald-500 to-brand-600 px-3 text-[11px] font-bold text-white shadow-[0_8px_18px_-10px_rgba(5,150,105,0.9)] transition hover:brightness-105 active:scale-95 disabled:cursor-wait disabled:opacity-60 sm:h-9 sm:px-4 sm:text-xs"
        >
            {pending ? (
                <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
            ) : (
                <Check className="h-3.5 w-3.5" strokeWidth={3} />
            )}
            {pending ? "..." : label}
        </button>
    );
}
