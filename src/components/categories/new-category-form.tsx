"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { createCategory, type ActionState } from "@/app/(dashboard)/categorias/actions";
import { ColorPicker } from "@/components/ui/color-picker";
import { categoryIcon } from "@/lib/finance/category-icons";
import { inputClass, labelClass, primaryButton } from "@/lib/ui/form-styles";

const initialState: ActionState = {};
const DEFAULT_COLOR = "#16a34a";

export function NewCategoryForm() {
  const [state, formAction, pending] = useActionState(createCategory, initialState);
  const [type, setType] = useState<"expense" | "income">("expense");
  const [color, setColor] = useState(DEFAULT_COLOR);
  const [name, setName] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) formRef.current?.reset();
  }, [state]);

  const Icon = categoryIcon(name);

  return (
    <form
      ref={formRef}
      action={formAction}
      onReset={() => {
        // reset() limpa os campos; o estado da prévia acompanha.
        setName("");
        setColor(DEFAULT_COLOR);
      }}
    >
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="color" value={color} />

      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-gray-100 p-1 dark:bg-gray-800">
        {(
          [
            { value: "expense", label: "Despesa", active: "bg-red-600 text-white" },
            { value: "income", label: "Receita", active: "bg-brand-600 text-white" },
          ] as const
        ).map((o) => (
          <button
            key={o.value}
            type="button"
            onClick={() => setType(o.value)}
            className={`rounded-xl px-2 py-2.5 text-sm font-semibold transition ${type === o.value ? o.active : "text-gray-600 dark:text-gray-400"
              }`}
          >
            {o.label}
          </button>
        ))}
      </div>

      <div className="mt-4 flex items-end gap-3">
        <span
          className="mb-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
          style={{ backgroundColor: `${color}26`, color }}
        >
          {/* eslint-disable-next-line react-hooks/static-components */}
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <label className={labelClass}>Nome</label>
          <input
            name="name"
            required
            maxLength={40}
            placeholder="Ex.: Pets"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      <div className="mt-4">
        <p className={labelClass}>Cor</p>
        <div className="mt-2">
          <ColorPicker value={color} onChange={setColor} />
        </div>
      </div>

      {state.error && <p className="mt-3 text-sm text-red-600">{state.error}</p>}
      {state.success && <p className="mt-3 text-sm text-brand-600">Categoria criada!</p>}

      <button type="submit" disabled={pending} className={`${primaryButton} mt-4`}>
        {pending ? "Salvando..." : "Criar categoria"}
      </button>
    </form>
  );
}