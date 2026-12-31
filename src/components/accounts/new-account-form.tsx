"use client";

import { useActionState, useEffect, useRef } from "react";
import { Plus } from "@/components/ui/icons";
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

      <p className="mt-3 text-xs text-gray-500">
        O saldo inicial é quanto já existe na conta hoje. Você pode ajustar depois.
      </p>

      {state.error && (
        <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-950/60 dark:text-red-400">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="mt-3 rounded-xl bg-brand-50 px-3 py-2 text-sm text-brand-700 dark:bg-brand-950/60 dark:text-brand-400">
          Conta criada!
        </p>
      )}

      <button type="submit" disabled={pending} className={`${primaryButton} mt-4`}>
        <Plus className="h-4 w-4" />
        {pending ? "Salvando..." : "Criar conta"}
      </button>
    </form>
  );
}