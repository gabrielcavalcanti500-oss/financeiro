"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "@/components/ui/icons";
import { deleteCard } from "@/app/(dashboard)/cartoes/actions";

export function DeleteCardPanel({ id, name }: { id: string; name: string }) {
    const router = useRouter();
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    function handleClick() {
        setError(null);
        if (!window.confirm(`Excluir o cartão "${name}"?`)) return;
        startTransition(async () => {
            const result = await deleteCard(id);
            if (result.error) {
                setError(result.error);
                return;
            }
            router.push("/cartoes");
            router.refresh();
        });
    }

    return (
        <div>
            <button
                onClick={handleClick}
                disabled={pending}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-white/70 px-4 py-3 text-sm font-semibold text-rose-600 backdrop-blur-xl transition hover:bg-rose-50 active:scale-[0.99] disabled:opacity-60 dark:border-rose-900/60 dark:bg-white/[0.03] dark:text-rose-400 dark:hover:bg-rose-950/30"
            >
                <Trash2 className="h-4 w-4" />
                {pending ? "Excluindo..." : "Excluir este cartão"}
            </button>
            {error && <p className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}
        </div>
    );
}
