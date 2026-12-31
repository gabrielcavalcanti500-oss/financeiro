"use client";

import { useActionState, useEffect, useRef } from "react";
import { createCardPurchase, type ActionState } from "@/app/(dashboard)/cartoes/actions";
import { inputClass, labelClass, primaryButton } from "@/lib/ui/form-styles";

type Category = { id: string; name: string };

const initialState: ActionState = {};

export function PurchaseForm({
  cardId,
  categories,
  defaultDate,
}: {
  cardId: string;
  categories: Category[];
  defaultDate: string;
}) {
  const [state, formAction, pending] = useActionState(createCardPurchase, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction}>
      <input type="hidden" name="card_id" value={cardId} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className={labelClass}>Descrição</label>
          <input name="description" required maxLength={100} placeholder="Ex.: Tênis" className={inputClass} />
        </div>

        <div>
          <label className={labelClass}>Valor total</label>
          <input name="total" required inputMode="decimal" placeholder="0,00" className={inputClass} />
        </div>

        <div>
          <label className={labelClass}>Parcelas</label>
          <input name="installments" type="number" min={1} max={48} defaultValue={1} required className={inputClass} />
        </div>

        <div>
          <label className={labelClass}>Data da compra</label>
          <input name="date" type="date" required defaultValue={defaultDate} className={inputClass} />
        </div>

        <div>
          <label className={labelClass}>Categoria</label>
          <select name="category_id" defaultValue="" className={inputClass}>
            <option value="">Sem categoria</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className={labelClass}>Observações</label>
          <input name="notes" maxLength={500} placeholder="Opcional" className={inputClass} />
        </div>
      </div>

      {state.error && (
        <p className="mt-3 rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="mt-3 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
          Compra salva!
        </p>
      )}

      <button type="submit" disabled={pending} className={`${primaryButton} mt-4`}>
        {pending ? "Salvando..." : "Salvar compra"}
      </button>
    </form>
  );
}