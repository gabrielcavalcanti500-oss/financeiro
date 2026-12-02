"use client";

import { useActionState } from "react";
import { updateProfile, type ActionState } from "@/app/(dashboard)/configuracoes/actions";
import { inputClass, labelClass, primaryButton } from "@/lib/ui/form-styles";

const initialState: ActionState = {};

export function ProfileForm({ fullName, email }: { fullName: string; email: string }) {
  const [state, formAction, pending] = useActionState(updateProfile, initialState);

  return (
    <form action={formAction}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass}>Nome</label>
          <input
            name="full_name"
            required
            maxLength={80}
            defaultValue={fullName}
            autoComplete="name"
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>E-mail</label>
          <input
            value={email}
            readOnly
            disabled
            className={`${inputClass} cursor-not-allowed bg-gray-100 text-gray-500 dark:bg-gray-800`}
          />
        </div>
      </div>

      {state.error && <p className="mt-3 text-sm text-red-600">{state.error}</p>}
      {state.success && <p className="mt-3 text-sm text-green-600">Perfil atualizado!</p>}

      <button type="submit" disabled={pending} className={`${primaryButton} mt-4`}>
        {pending ? "Salvando..." : "Salvar"}
      </button>
    </form>
  );
}