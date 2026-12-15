"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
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
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-red-200 px-4 py-3 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-60 dark:border-red-900 dark:hover:bg-red-950"
            >
                <Trash2 className="h-4 w-4" />
                {pending ? "Excluindo..." : "Excluir este cartão"}
            </button>
            {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
        </div>
    );
}