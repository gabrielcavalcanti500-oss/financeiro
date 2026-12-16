"use client";

import { useActionState, useEffect, useRef } from "react";
import { createAccount, type ActionState } from "@/app/(dashboard)/contas/actions";
import { ACCOUNT_TYPE_LABELS } from "@/lib/finance/labels";
import { inputClass, labelClass, primaryButton } from "@/lib/ui/form-styles";

const initialState: ActionState = {};

export function NewAccountForm() {
  const [state, formAction, pending] = useActionState(createAccount, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction}>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className={labelClass}>Nome</label>
          <input name="name" required maxLength={60} placeholder="Ex.: Nubank" className={inputClass} />
        </div>

        <div>
          <label className={labelClass}>Tipo</label>
          <select name="type" defaultValue="checking" className={inputClass}>
            {Object.entries(ACCOUNT_TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={labelClass}>Saldo inicial</label>
          <input name="initial_balance" inputMode="decimal" placeholder="0,00" className={inputClass} />
        </div>
      </div>

      {state.error && <p className="mt-3 text-sm text-red-600">{state.error}</p>}
      {state.success && <p className="mt-3 text-sm text-green-600">Conta criada!</p>}

      <button type="submit" disabled={pending} className={`${primaryButton} mt-4`}>
        {pending ? "Salvando..." : "Criar conta"}
      </button>
    </form>
  );
}