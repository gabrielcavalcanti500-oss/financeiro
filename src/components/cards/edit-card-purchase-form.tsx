"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { ActionState } from "@/app/(dashboard)/cartoes/actions";

type Option = { id: string; name: string };

const initialState: ActionState = {};

const inputClass =
    "mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-600/20 dark:border-gray-700 dark:bg-gray-950";
const labelClass = "text-sm font-medium text-gray-700 dark:text-gray-300";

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
        <form
            action={formAction}
            className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900"
        >
            <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                    <label className={labelClass}>Descrição</label>
                    <input name="description" required maxLength={100} defaultValue={initial.description} className={inputClass} />
                </div>

                <div>
                    <label className={labelClass}>Valor total</label>
                    <input name="total" required inputMode="decimal" defaultValue={initial.total} className={inputClass} />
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

            <p className="mt-4 text-xs text-gray-500">
                Ao mudar valor, parcelas, data ou cartão, as parcelas são recalculadas e a compra pode ir para outra
                fatura. Isso é permitido desde que o pagamento já registrado em uma fatura não fique maior que o novo
                total dela.
            </p>

            {state.error && <p className="mt-3 text-sm text-red-600">{state.error}</p>}

            <div className="mt-4 flex items-center gap-3">
                <button
                    type="submit"
                    disabled={pending}
                    className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-green-700 disabled:opacity-60"
                >
                    {pending ? "Salvando..." : "Salvar alterações"}
                </button>
                <Link href={cancelHref} className="text-sm font-medium text-gray-500 hover:underline">
                    Cancelar
                </Link>
            </div>
        </form>
    );
}