"use client";

import { useState, useTransition } from "react";
import { Copy } from "@/components/ui/icons";
import { copyPreviousMonth } from "@/app/(dashboard)/orcamentos/actions";

export function CopyBudgetsButton({ year, month }: { year: number; month: number }) {
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleClick() {
    setMessage(null);
    startTransition(async () => {
      const result = await copyPreviousMonth(year, month);
      if (result.error) {
        setMessage(result.error);
      } else if (!result.copied) {
        setMessage("Nada para copiar: o mês anterior não tem orçamentos novos para este mês.");
      } else {
        setMessage(`${result.copied} orçamento(s) copiado(s).`);
      }
    });
  }

  return (
    <div>
      <button
        onClick={handleClick}
        disabled={pending}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium transition hover:bg-gray-100 active:scale-[0.99] disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:hover:bg-gray-800 sm:w-auto"
      >
        <Copy className="h-4 w-4" />
        {pending ? "Copiando..." : "Copiar do mês anterior"}
      </button>
      {message && <p className="mt-2 text-xs text-gray-500">{message}</p>}
    </div>
  );
}