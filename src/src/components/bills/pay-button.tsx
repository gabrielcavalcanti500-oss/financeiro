"use client";

import { useTransition } from "react";
import { Check } from "lucide-react";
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
            className="flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-green-600 px-3 text-xs font-semibold text-white transition hover:bg-green-700 active:scale-95 disabled:opacity-60 sm:px-4"
        >
            <Check className="h-4 w-4" strokeWidth={2.5} />
            <span className="hidden sm:inline">{pending ? "..." : label}</span>
        </button>
    );
}