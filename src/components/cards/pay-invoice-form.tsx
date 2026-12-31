"use client";

import { useActionState } from "react";
import { payInvoice, type ActionState } from "@/app/(dashboard)/cartoes/actions";
import { inputClass, labelClass, primaryButton } from "@/lib/ui/form-styles";

type Account = { id: string; name: string };

const initialState: ActionState = {};

export function PayInvoiceForm({
  cardId,
  year,
  month,
  accounts,
  defaultAccountId,
  defaultAccountName,
  defaultAmount,
  defaultDate,
}: {
  cardId: string;
  year: number;
  month: number;
  accounts: Account[];
  defaultAccountId?: string | null;
  defaultAccountName?: string | null;
  defaultAmount: string; // ex.: "350,00"
  defaultDate: string;
}) {
  const [state, formAction, pending] = useActionState(payInvoice, initialState);

  if (accounts.length === 0) {
    return (
      <p className="text-sm text-slate-500 dark:text-gray-400">
        Crie uma conta para poder pagar a fatura.
      </p>
    );
  }

  return (
    <form action={formAction}>
      <input type="hidden" name="card_id" value={cardId} />
      <input type="hidden" name="year" value={year} />
      <input type="hidden" name="month" value={month} />

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className={labelClass}>Pagar com a conta</label>
          <select name="account_id" required defaultValue={defaultAccountId ?? ""} className={inputClass}>
            <option value="" disabled>
              Selecione
            </option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelClass}>Valor</label>
          {/* key: ao mudar de fatura ou de restante, o campo recebe o novo valor sugerido */}
          <input
            key={`${year}-${month}-${defaultAmount}`}
            name="amount"
            required
            inputMode="decimal"
            defaultValue={defaultAmount}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Data do pagamento</label>
          <input name="date" type="date" required defaultValue={defaultDate} className={inputClass} />
        </div>
      </div>

      {defaultAccountName && (
        <p className="mt-3 text-xs text-slate-500 dark:text-gray-400">
          Conta vinculada ao cartão: <span className="font-semibold text-slate-700 dark:text-gray-200">{defaultAccountName}</span>.
          Ela já vem selecionada, mas você pode escolher outra.
        </p>
      )}

      {state.error && (
        <p className="mt-3 rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="mt-3 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
          Pagamento registrado!
        </p>
      )}

      <button type="submit" disabled={pending} className={`${primaryButton} mt-4`}>
        {pending ? "Registrando..." : "Registrar pagamento"}
      </button>
    </form>
  );
}