"use client";

import { useTransition } from "react";
import { LoaderCircle, Pause, Play } from "@/components/ui/icons";
import { setRecurringActive } from "@/app/(dashboard)/a-pagar/actions";

export function PauseRecurringButton({
    id,
    name,
    active,
}: {
    id: string;
    name: string;
    active: boolean;
}) {
    const [pending, startTransition] = useTransition();

    function handleClick() {
        if (
            active &&
            !window.confirm(
                `Pausar a conta fixa "${name}"?\n\nAs cobranças futuras ainda não pagas serão removidas. Você pode retomar depois.`
            )
        ) {
            return;
        }
        startTransition(async () => {
            const result = await setRecurringActive(id, !active);
            if (result.error) window.alert(result.error);
        });
    }

    return (
        <button
            type="button"
            onClick={handleClick}
            disabled={pending}
            aria-label={`${active ? "Pausar" : "Retomar"} ${name}`}
            title={active ? "Pausar conta fixa" : "Retomar conta fixa"}
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition active:scale-95 disabled:cursor-wait disabled:opacity-50 sm:h-9 sm:w-9 ${
                active
                    ? "text-slate-400 hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-950/50 dark:hover:text-amber-400"
                    : "text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/50"
            }`}
        >
            {pending ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : active ? (
                <Pause className="h-4 w-4" />
            ) : (
                <Play className="h-4 w-4" />
            )}
        </button>
    );
}
