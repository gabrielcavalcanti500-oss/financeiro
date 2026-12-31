"use client";

import { useTransition } from "react";
import { LoaderCircle, Trash2 } from "@/components/ui/icons";
import { deleteRecurring } from "@/app/(dashboard)/a-pagar/actions";

export function DeleteRecurringButton({ id, name }: { id: string; name: string }) {
    const [pending, startTransition] = useTransition();

    function handleClick() {
        if (
            !window.confirm(
                `Excluir a conta fixa "${name}"?\n\nAs cobranças futuras ainda não pagas serão removidas. O que já foi pago ou lançado no cartão continua no histórico.`
            )
        ) {
            return;
        }
        startTransition(async () => {
            const result = await deleteRecurring(id);
            if (result.error) window.alert(result.error);
        });
    }

    return (
        <button
            type="button"
            onClick={handleClick}
            disabled={pending}
            aria-label={`Excluir ${name}`}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 active:scale-95 disabled:cursor-wait disabled:opacity-50 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 sm:h-9 sm:w-9"
        >
            {pending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
        </button>
    );
}
