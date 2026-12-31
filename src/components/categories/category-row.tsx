"use client";

import { useState, useTransition } from "react";
import { Check, Pencil, Trash2, X } from "@/components/ui/icons";
import { deleteCategory, updateCategory } from "@/app/(dashboard)/categorias/actions";
import { ColorPicker } from "@/components/ui/color-picker";
import { categoryIcon } from "@/lib/finance/category-icons";
import { inputClass } from "@/lib/ui/form-styles";

type Props = { id: string; name: string; color: string };

const iconButton =
  "rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 disabled:opacity-50 dark:hover:bg-gray-800";

export function CategoryRow({ id, name, color }: Props) {
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(name);
  const [draftColor, setDraftColor] = useState(color);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function startEdit() {
    setDraftName(name);
    setDraftColor(color);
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
      const result = await updateCategory(id, draftName, draftColor);
      if (result.error) {
        setError(result.error);
        return;
      }
      setEditing(false);
    });
  }

  function remove() {
    if (
      !window.confirm(
        `Excluir a categoria "${name}"? Os lançamentos dela ficarão como "Sem categoria".`
      )
    ) {
      return;
    }
    startTransition(async () => {
      const result = await deleteCategory(id);
      if (result.error) window.alert(result.error);
    });
  }

  if (editing) {
    const EditIcon = categoryIcon(draftName);
    return (
      <li className="p-4">
        <div className="flex items-center gap-3">
          <span
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
            style={{ backgroundColor: `${draftColor}26`, color: draftColor }}
          >
            {/* eslint-disable-next-line react-hooks/static-components */}
            <EditIcon className="h-5 w-5" />
          </span>
          <input
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            maxLength={40}
            aria-label="Nome da categoria"
            className={`${inputClass} mt-0 min-w-0 flex-1`}
          />
        </div>

        <div className="mt-3">
          <ColorPicker value={draftColor} onChange={setDraftColor} />
        </div>

        {error && <p className="mt-2 text-xs text-red-600">{error}</p>}

        <div className="mt-4 flex gap-2">
          <button
            onClick={save}
            disabled={pending}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60 sm:flex-none"
          >
            <Check className="h-4 w-4" />
            {pending ? "Salvando..." : "Salvar"}
          </button>
          <button
            onClick={cancel}
            disabled={pending}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-gray-300 px-3 py-2.5 text-sm font-medium transition hover:bg-gray-100 disabled:opacity-60 dark:border-gray-700 dark:hover:bg-gray-800 sm:flex-none"
          >
            <X className="h-4 w-4" />
            Cancelar
          </button>
        </div>
      </li>
    );
  }

  const Icon = categoryIcon(name);

  return (
    <li className="flex items-center gap-3 p-3">
      <span
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
        style={{ backgroundColor: `${color}26`, color }}
      >
        {/* eslint-disable-next-line react-hooks/static-components */}
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1 truncate font-medium">{name}</span>
      <button onClick={startEdit} disabled={pending} aria-label={`Editar ${name}`} className={iconButton}>
        <Pencil className="h-4 w-4" />
      </button>
      <button
        onClick={remove}
        disabled={pending}
        aria-label={`Excluir ${name}`}
        className={`${iconButton} hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950`}
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </li>
  );
}