"use client";

import { useActionState, useEffect, useRef } from "react";
import { createCard, type ActionState } from "@/app/(dashboard)/cartoes/actions";
import { inputClass, labelClass, primaryButton } from "@/lib/ui/form-styles";

const initialState: ActionState = {};

export function NewCardForm({ accounts }: { accounts: { id: string; name: string }[] }) {
  const [state, formAction, pending] = useActionState(createCard, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction}>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label className={labelClass}>Nome</label>
          <input name="name" required maxLength={40} placeholder="Ex.: Nubank" className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Limite</label>
          <input name="credit_limit" inputMode="decimal" placeholder="5000,00" className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Dia do fechamento</label>
          <input name="closing_day" type="number" min={1} max={28} required placeholder="Ex.: 3" className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Dia do vencimento</label>
          <input name="due_day" type="number" min={1} max={28} required placeholder="Ex.: 10" className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Conta vinculada</label>
          <select name="account_id" defaultValue="" className={inputClass}>
            <option value="">Nenhuma</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p className="mt-3 text-xs text-slate-500 dark:text-gray-400">
        A conta vinculada já vem selecionada ao pagar a fatura. As compras no cartão não alteram o saldo
        da conta: o saldo só muda quando o pagamento da fatura é registrado.
      </p>

      {state.error && (
        <p className="mt-3 rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="mt-3 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
          Cartão criado!
        </p>
      )}

      <button type="submit" disabled={pending} className={`${primaryButton} mt-4`}>
        {pending ? "Salvando..." : "Criar cartão"}
      </button>
    </form>
  );
}