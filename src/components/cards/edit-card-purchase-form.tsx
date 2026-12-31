"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { ActionState } from "@/app/(dashboard)/cartoes/actions";
import { inputClass, labelClass, panelClass, primaryButton } from "@/lib/ui/form-styles";

type Option = { id: string; name: string };

const initialState: ActionState = {};

export function EditCardPurchaseForm({
    action,
    cards,
    categories,
    initial,
    cancelHref,
}: {
    action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
    cards: Option[];
    categories: Option[];
    initial: {
        description: string;
        total: string; // ex.: "120,50"
        installments: number;
        date: string; // YYYY-MM-DD
        cardId: string;
        categoryId: string;
        notes: string;
    };
    cancelHref: string;
}) {
    const [state, formAction, pending] = useActionState(action, initialState);

    return (
        <form action={formAction} className={`${panelClass} mx-auto w-full max-w-xl`}>
            <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                    <label className={labelClass}>Descrição</label>
                    <input
                        name="description"
                        required
                        maxLength={100}
                        defaultValue={initial.description}
                        className={inputClass}
                    />
                </div>

                <div>
                    <label className={labelClass}>Valor total</label>
                    <input
                        name="total"
                        required
                        inputMode="decimal"
                        defaultValue={initial.total}
                        className={inputClass}
                    />
                </div>

                <div>
                    <label className={labelClass}>Parcelas</label>
                    <input
                        name="installments"
                        type="number"
                        min={1}
                        max={48}
                        required
                        defaultValue={initial.installments}
                        className={inputClass}
                    />
                </div>

                <div>
                    <label className={labelClass}>Data da compra</label>
                    <input name="date" type="date" required defaultValue={initial.date} className={inputClass} />
                </div>

                <div>
                    <label className={labelClass}>Cartão</label>
                    <select name="card_id" required defaultValue={initial.cardId} className={inputClass}>
                        {cards.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className={labelClass}>Categoria</label>
                    <select name="category_id" defaultValue={initial.categoryId} className={inputClass}>
                        <option value="">Sem categoria</option>
                        {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className={labelClass}>Observações</label>
                    <input name="notes" maxLength={500} defaultValue={initial.notes} className={inputClass} />
                </div>
            </div>

            <p className="mt-4 rounded-xl bg-brand-50/70 px-3.5 py-2.5 text-xs text-slate-500 dark:bg-white/[0.04] dark:text-gray-400">
                Ao mudar valor, parcelas, data ou cartão, as parcelas são recalculadas e a compra pode ir para outra
                fatura. Isso é permitido desde que o pagamento já registrado em uma fatura não fique maior que o novo
                total dela.
            </p>

            {state.error && (
                <p className="mt-4 rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
                    {state.error}
                </p>
            )}

            <div className="mt-5 flex flex-col-reverse items-stretch gap-2 sm:flex-row sm:items-center">
                <Link
                    href={cancelHref}
                    className="inline-flex items-center justify-center rounded-2xl border border-brand-950/[0.08] bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-brand-50/50 active:scale-[0.99] dark:border-white/10 dark:bg-white/[0.04] dark:text-gray-200 dark:hover:bg-white/[0.08]"
                >
                    Cancelar
                </Link>
                <button type="submit" disabled={pending} className={primaryButton}>
                    {pending ? "Salvando..." : "Salvar alterações"}
                </button>
            </div>
        </form>
    );
}
