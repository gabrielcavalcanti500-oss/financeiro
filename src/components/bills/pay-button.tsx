"use client";

import { useTransition } from "react";
import { Check } from "lucide-react";
import { setTransactionPaid } from "@/app/(dashboard)/a-pagar/actions";

export function PayButton({ id, type }: { id: string; type: "income" | "expense" }) {
    const [pending, startTransition] = useTransition();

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
            className="flex shrink-0 items-center gap-1 rounded-lg border border-green-600/40 px-3 py-1.5 text-xs font-semibold text-green-700 transition hover:bg-green-50 disabled:opacity-60 dark:text-green-400 dark:hover:bg-green-950"
        >
            <Check className="h-3.5 w-3.5" />
            {pending ? "..." : type === "income" ? "Receber" : "Pagar"}
        </button>
    );
}