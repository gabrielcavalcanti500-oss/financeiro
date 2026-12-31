"use client";

import { useActionState } from "react";
import { updateCard, type ActionState } from "@/app/(dashboard)/cartoes/actions";
import { inputClass, labelClass, primaryButton } from "@/lib/ui/form-styles";

const initialState: ActionState = {};

export function EditCardForm({
  id,
  name,
  creditLimit,
  closingDay,
  dueDay,
  accountId,
  accounts,
}: {
  id: string;
  name: string;
  creditLimit: number;
  closingDay: number;
  dueDay: number;
  accountId: string | null;
  accounts: { id: string; name: string; archived?: boolean }[];
}) {
  const [state, formAction, pending] = useActionState(updateCard, initialState);

  return (
    // key: após salvar, os campos recebem os valores atualizados
    <form key={`${name}-${creditLimit}-${closingDay}-${dueDay}-${accountId ?? ""}`} action={formAction}>
      <input type="hidden" name="id" value={id} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass}>Nome</label>
          <input name="name" required maxLength={40} defaultValue={name} className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Limite</label>
          <input
            name="credit_limit"
            inputMode="decimal"
            defaultValue={creditLimit.toFixed(2).replace(".", ",")}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Dia do fechamento</label>
          <input name="closing_day" type="number" min={1} max={28} required defaultValue={closingDay} className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Dia do vencimento</label>
          <input name="due_day" type="number" min={1} max={28} required defaultValue={dueDay} className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Conta vinculada</label>
          <select name="account_id" defaultValue={accountId ?? ""} className={inputClass}>
            <option value="">Nenhuma</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
                {a.archived ? " (arquivada)" : ""}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p className="mt-3 text-xs text-slate-500 dark:text-gray-400">
        A conta vinculada já vem selecionada ao pagar a fatura, mas o saldo só muda quando o pagamento
        é registrado. Mudar fechamento ou vencimento vale para as compras novas: as já lançadas
        continuam nas mesmas faturas. Nas faturas antigas, as datas exibidas passam a usar os dias novos.
      </p>

      {state.error && (
        <p className="mt-3 rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="mt-3 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
          Cartão atualizado!
        </p>
      )}

      <button type="submit" disabled={pending} className={`${primaryButton} mt-4`}>
        {pending ? "Salvando..." : "Salvar alterações"}
      </button>
    </form>
  );
}