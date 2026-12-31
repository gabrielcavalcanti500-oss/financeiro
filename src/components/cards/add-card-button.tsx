"use client";

import { Plus } from "@/components/ui/icons";

export function AddCardButton() {
  return (
    <button
      type="button"
      onClick={() => {
        const panel = document.getElementById("adicionar-cartao");
        if (panel instanceof HTMLDetailsElement) panel.open = true;
        panel?.scrollIntoView({ behavior: "smooth", block: "start" });
        window.setTimeout(() => {
          panel?.querySelector<HTMLInputElement>("input[name='name']")?.focus({ preventScroll: true });
        }, 350);
      }}
      className="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-linear-to-r from-brand-600 to-emerald-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-[0_14px_28px_-14px_rgba(11,134,212,0.85)] transition hover:brightness-105 active:scale-95 sm:px-4 sm:text-sm"
    >
      <Plus className="h-4 w-4" strokeWidth={2.5} />
      Adicionar cartão
    </button>
  );
}
