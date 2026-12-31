"use client";

import { useState, useTransition } from "react";
import { Check, Target, Trash2 } from "@/components/ui/icons";
import { addGoalContribution, deleteGoal } from "@/app/(dashboard)/metas/actions";
import { formatBRL } from "@/lib/finance/money";

type Props = {
    id: string;
    name: string;
    target: number;
    saved: number;
    deadlineLabel: string | null;
    hint: string | null;
    overdue: boolean;
};

const QUICK_AMOUNTS = [50, 100, 200, 500];

export function GoalCard({ id, name, target, saved, deadlineLabel, hint, overdue }: Props) {
    const [amount, setAmount] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    // Comparações em centavos, para não depender de ponto flutuante.
    const targetCents = Math.round(target * 100);
    const savedCents = Math.round(saved * 100);
    const percent = targetCents > 0 ? (savedCents / targetCents) * 100 : 0;
    const done = savedCents >= targetCents;
    const remaining = Math.max(targetCents - savedCents, 0) / 100;

    function submit(kind: "deposit" | "withdraw") {
        setError(null);
        startTransition(async () => {
            const result = await addGoalContribution(id, amount, kind);
            if (result.error) {
                setError(result.error);
                return;
            }
            setAmount("");
        });
    }

    function remove() {
        if (
            !window.confirm(
                `Excluir a meta "${name}"?\n\nNenhum dinheiro sai das suas contas: só deixa de ser reservado.`
            )
        ) {
            return;
        }
        startTransition(async () => {
            const result = await deleteGoal(id);
            if (result.error) window.alert(result.error);
        });
    }

    return (
        <li
            className={`animate-fade-up rounded-3xl border bg-white p-4 shadow-sm dark:bg-gray-900 ${done ? "border-brand-500/60" : "border-gray-200/80 dark:border-gray-800"
                }`}
        >
            <div className="flex items-start gap-3">
                <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${done ? "bg-brand-600 text-white" : "bg-brand-100 text-brand-700 dark:bg-brand-950 dark:text-brand-400"
                        }`}
                >
                    {done ? <Check className="h-5 w-5" /> : <Target className="h-5 w-5" />}
                </span>

                <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{name}</p>
                    <p className="text-xs text-gray-500">
                        {done ? "Meta concluída!" : `Faltam ${formatBRL(remaining)}`}
                        {deadlineLabel && <span className="capitalize"> · até {deadlineLabel}</span>}
                    </p>
                </div>

                <button
                    onClick={remove}
                    disabled={pending}
                    aria-label={`Excluir ${name}`}
                    className="rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:hover:bg-red-950"
                >
                    <Trash2 className="h-4 w-4" />
                </button>
            </div>

            <div className="mt-4 flex items-end justify-between gap-2">
                <p className="text-2xl font-bold tracking-tight tabular-nums">{formatBRL(saved)}</p>
                <p className="pb-0.5 text-xs text-gray-500">
                    {Math.min(Math.floor(percent), 100)}% de {formatBRL(target)}
                </p>
            </div>

            <div className="mt-2 h-3 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                <div
                    className={`h-full rounded-full transition-all ${done ? "bg-brand-600" : "bg-brand-500"}`}
                    style={{ width: `${Math.min(Math.max(percent, 0), 100)}%` }}
                />
            </div>

            {overdue && <p className="mt-2 text-xs font-medium text-red-600">O prazo desta meta já passou.</p>}
            {!done && hint && <p className="mt-2 text-xs text-gray-500">{hint}</p>}

            <div className="mt-4 flex flex-wrap gap-1.5">
                {QUICK_AMOUNTS.map((n) => (
                    <button
                        key={n}
                        type="button"
                        onClick={() => setAmount(String(n))}
                        className="rounded-full border border-gray-200 px-3 py-1 text-xs font-medium text-gray-600 transition hover:bg-gray-100 active:scale-95 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                    >
                        +{n}
                    </button>
                ))}
            </div>

            <div className="mt-2 flex items-center gap-2">
                <input
                    value={amount}
                    onChange={(e) => setAmount(e.target.value.replace(/[^0-9.,]/g, ""))}
                    inputMode="decimal"
                    placeholder="Valor"
                    aria-label={`Valor para ${name}`}
                    className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-600 focus:bg-white focus:ring-2 focus:ring-brand-600/20 dark:border-gray-700 dark:bg-gray-950"
                />
                <button
                    onClick={() => submit("deposit")}
                    disabled={pending || amount === ""}
                    className="rounded-xl bg-brand-600 px-3.5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 active:scale-95 disabled:opacity-50"
                >
                    Guardar
                </button>
                <button
                    onClick={() => submit("withdraw")}
                    disabled={pending || amount === "" || savedCents === 0}
                    className="rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm font-semibold transition hover:bg-gray-100 active:scale-95 disabled:opacity-50 dark:border-gray-700 dark:hover:bg-gray-800"
                >
                    Retirar
                </button>
            </div>

            {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
        </li>
    );
}