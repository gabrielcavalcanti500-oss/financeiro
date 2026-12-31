"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Archive, ArchiveRestore, Check, CreditCard, Pencil, Trash2, X } from "@/components/ui/icons";
import {
  deleteAccount,
  setAccountArchived,
  updateAccount,
} from "@/app/(dashboard)/contas/actions";
import { BankMark } from "@/components/ui/bank-mark";
import { accountColor } from "@/lib/finance/account-style";
import { ACCOUNT_TYPE_LABELS } from "@/lib/finance/labels";
import { formatBRL } from "@/lib/finance/money";
import { inputClass, labelClass } from "@/lib/ui/form-styles";

type Props = {
  id: string;
  name: string;
  type: string;
  initialBalance: number;
  balance: number;
  archived: boolean;
  /** Fatia desta conta no total (0 a 100), ou null quando não se aplica. */
  share: number | null;
  cards: { id: string; name: string }[];
};

const TILE =
  "relative flex min-w-0 flex-col overflow-hidden rounded-3xl border border-gray-200/80 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900";

const actionButton =
  "flex flex-1 items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-medium text-gray-600 transition hover:bg-black/5 active:scale-95 disabled:opacity-50 dark:text-gray-300 dark:hover:bg-white/10";

function toInput(value: number) {
  return value.toFixed(2).replace(".", ",");
}

export function AccountRow({ id, name, type, initialBalance, balance, archived, share, cards }: Props) {
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(name);
  const [draftType, setDraftType] = useState(type);
  const [draftBalance, setDraftBalance] = useState(toInput(initialBalance));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const accent = accountColor(name, type);

  function startEdit() {
    setDraftName(name);
    setDraftType(type);
    setDraftBalance(toInput(initialBalance));
    setError(null);
    setEditing(true);
  }

  function cancel() {
    setError(null);
    setEditing(false);
  }

  function save() {
    setError(null);
    startTransition(async () => {
      const result = await updateAccount(id, draftName, draftType, draftBalance);
      if (result.error) {
        setError(result.error);
        return;
      }
      setEditing(false);
    });
  }

  function toggleArchive() {
    setError(null);
    startTransition(async () => {
      const result = await setAccountArchived(id, !archived);
      if (result.error) setError(result.error);
    });
  }

  function remove() {
    setError(null);
    if (!window.confirm(`Excluir a conta "${name}"?`)) return;

    if (cards.length > 0) {
      const cardNote =
        cards.length === 1
          ? `O cartão "${cards[0].name}" continuará existindo, mas ficará sem conta vinculada.`
          : `Os cartões ${cards.map((c) => `"${c.name}"`).join(", ")} continuarão existindo, mas ficarão sem conta vinculada.`;
      if (!window.confirm(`${cardNote}\n\nContinuar?`)) return;
    }

    startTransition(async () => {
      const first = await deleteAccount(id, false);
      if (first.success) return;

      if (first.needsConfirmation) {
        const ok = window.confirm(
          `A conta "${name}" tem ${first.count} lançamento(s), incluindo transferências com outras contas.\n\n` +
          `Excluir a conta e TODOS esses lançamentos? O saldo das outras contas pode mudar. ` +
          `Isso não pode ser desfeito.`
        );
        if (!ok) return;

        const second = await deleteAccount(id, true);
        if (second.error) setError(second.error);
        return;
      }

      if (first.error) setError(first.error);
    });
  }

  if (editing) {
    return (
      <li className={`${TILE} animate-fade-up`}>
        <div className="relative">
          <div className="flex items-center gap-3">
            <BankMark name={name} type={type} size="lg" />
            <div className="min-w-0">
              <p className="font-semibold">Editar conta</p>
              <p className="truncate text-xs text-gray-500">{name}</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4">
            <div>
              <label className={labelClass}>Nome</label>
              <input
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                maxLength={60}
                autoFocus
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Tipo</label>
              <select value={draftType} onChange={(e) => setDraftType(e.target.value)} className={inputClass}>
                {Object.entries(ACCOUNT_TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Saldo inicial</label>
              <input
                value={draftBalance}
                onChange={(e) => setDraftBalance(e.target.value)}
                inputMode="decimal"
                className={inputClass}
              />
            </div>
          </div>

          <p className="mt-3 text-xs text-gray-500">
            Alterar o saldo inicial muda o saldo atual na mesma quantia.
          </p>
          {error && (
            <p className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-600 dark:bg-red-950/60 dark:text-red-400">
              {error}
            </p>
          )}

          <div className="mt-4 flex gap-2">
            <button
              onClick={save}
              disabled={pending}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
            >
              <Check className="h-4 w-4" />
              {pending ? "Salvando..." : "Salvar"}
            </button>
            <button
              onClick={cancel}
              disabled={pending}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-gray-300 px-3 py-2.5 text-sm font-medium transition hover:bg-gray-100 disabled:opacity-60 dark:border-gray-700 dark:hover:bg-gray-800"
            >
              <X className="h-4 w-4" />
              Cancelar
            </button>
          </div>
        </div>
      </li>
    );
  }

  return (
    <li className={`${TILE} animate-fade-up ${archived ? "opacity-75" : ""}`}>
      {/* Brilho suave na cor da conta */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ backgroundImage: `linear-gradient(135deg, ${accent}24, transparent 60%)` }}
      />

      <div className="relative flex flex-1 flex-col">
        <div className="flex items-start gap-3">
          <BankMark name={name} type={type} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{name}</p>
            <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-gray-500">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: accent }} />
              {ACCOUNT_TYPE_LABELS[type] ?? type}
              {archived && (
                <span className="ml-1 rounded-full bg-gray-100 px-2 py-0.5 text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                  Arquivada
                </span>
              )}
            </p>
          </div>
        </div>

        {cards.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-500">
              <CreditCard className="h-3.5 w-3.5" />
              {cards.length === 1 ? "Cartão" : "Cartões"}
            </span>
            {cards.map((card) => (
              <Link
                key={card.id}
                href={`/cartoes/${card.id}`}
                title={`Abrir o cartão ${card.name}`}
                className="inline-flex max-w-full items-center gap-1 rounded-full border border-brand-200/70 bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-700 transition hover:bg-brand-100 dark:border-brand-900 dark:bg-brand-950/50 dark:text-brand-400 dark:hover:bg-brand-950"
              >
                <CreditCard className="h-3 w-3 shrink-0" />
                <span className="truncate">{card.name}</span>
              </Link>
            ))}
          </div>
        )}

        <div className="mt-5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">Saldo atual</p>
          <p
            className={`mt-0.5 truncate text-2xl font-bold tracking-tight tabular-nums ${balance < 0 ? "text-red-600 dark:text-red-400" : ""
              }`}
          >
            {formatBRL(balance)}
          </p>
        </div>

        <div className="mb-4 mt-2 min-h-7">
          {share !== null ? (
            <>
              <div className="h-1.5 overflow-hidden rounded-full bg-black/5 dark:bg-white/10">
                <div className="h-full rounded-full" style={{ width: `${share}%`, backgroundColor: accent }} />
              </div>
              <p className="mt-1 text-xs text-gray-500">{share.toFixed(0)}% do total</p>
            </>
          ) : balance < 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-600 dark:bg-red-950/60 dark:text-red-400">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
              Saldo negativo
            </span>
          ) : initialBalance !== 0 ? (
            <p className="text-xs text-gray-500">Saldo inicial {formatBRL(initialBalance)}</p>
          ) : null}
        </div>

        <div className="mt-auto flex gap-1 border-t border-black/5 pt-2 dark:border-white/10">
          <button onClick={startEdit} disabled={pending} className={actionButton}>
            <Pencil className="h-3.5 w-3.5" />
            Editar
          </button>
          <button onClick={toggleArchive} disabled={pending} className={actionButton}>
            {archived ? <ArchiveRestore className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
            {archived ? "Reativar" : "Arquivar"}
          </button>
          <button
            onClick={remove}
            disabled={pending}
            className={`${actionButton} hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950`}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Excluir
          </button>
        </div>

        {error && (
          <p className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-600 dark:bg-red-950/60 dark:text-red-400">
            {error}
          </p>
        )}
      </div>
    </li>
  );
}
