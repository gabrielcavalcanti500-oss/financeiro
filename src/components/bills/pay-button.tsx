"use client";

import { useTransition } from "react";
import { setTransactionPaid } from "@/app/(dashboard)/a-pagar/actions";

export function PayButton({ id, type }: { id: string; type: "income" | "expense" }) {
    const [pending, startTransition] = useTransition();
    const label = type === "income" ? "Receber" : "Pagar";

    function handleClick() {
        startTransition(async () => {
            const result = await setTransactionPaid(id, true);
            if (result.error) window.alert(result.error);
        });
    }

    return (
        <button
            onClick={handleClick}
            disabled={pending}
            aria-label={label}
            className="flex h-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 px-3.5 text-[11px] font-bold text-white transition hover:bg-emerald-700 active:scale-95 disabled:opacity-60 sm:h-9 sm:px-4 sm:text-xs"
        >
            {pending ? "..." : label}
        </button>
    );
}
