import Link from "next/link";
import { connection } from "next/server";
import { CreditCard, Plus } from "lucide-react";
import { cardGradient } from "@/lib/finance/card-style";
import { nextOpenInvoice, type InvoiceRow } from "@/lib/finance/card-invoices";
import { shortMonthLabel, todayISO } from "@/lib/finance/dates";
import { dueText, type DueTone } from "@/lib/finance/due";
import { formatBRL } from "@/lib/finance/money";
import { createClient } from "@/lib/supabase/server";
import { CardDeleteButton } from "./card-delete-button";
import { NewCardForm } from "./new-card-form";

type Row = {
  card_id: string;
  name: string;
  credit_limit: number | string;
  closing_day: number;
  due_day: number;
  used: number | string;
  available: number | string;
};

// Etiqueta do prazo sobre o degradê do cartão.
const PILL: Record<DueTone, string> = {
  red: "bg-red-500 text-white",
  amber: "bg-amber-300 text-amber-950",
  gray: "bg-white/20 text-white",
};

export async function CardList() {
  await connection();

  const supabase = await createClient();
  const today = todayISO();

  const [cardsRes, invoicesRes] = await Promise.all([
    supabase
      .from("card_summary")
      .select("card_id, name, credit_limit, closing_day, due_day, used, available")
      .order("name"),
    supabase.from("card_invoices").select("card_id, invoice_year, invoice_month, total, paid"),
  ]);

  if (cardsRes.error || invoicesRes.error) {
    const err = cardsRes.error ?? invoicesRes.error;
    console.error("cartoes:", err?.code, err?.message);
    return (
      <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
        Não foi possível carregar os cartões. Verifique se a migration foi aplicada.
      </p>
    );
  }

  const cards = (cardsRes.data ?? []) as Row[];
  const invoices = (invoicesRes.data ?? []) as InvoiceRow[];

  return (
    <div className="space-y-5">
      {cards.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-gray-300 p-8 text-center dark:border-gray-700">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400">
            <CreditCard className="h-6 w-6" />
          </span>
          <p className="mt-3 font-semibold">Nenhum cartão ainda</p>
          <p className="mt-1 text-sm text-gray-500">Cadastre o primeiro abaixo para acompanhar faturas e limite.</p>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {cards.map((c) => {
            const limit = Number(c.credit_limit);
            const used = Number(c.used);
            const available = Number(c.available);
            const limitCents = Math.round(limit * 100);
            const usedCents = Math.round(used * 100);
            const percent = limitCents > 0 ? (usedCents / limitCents) * 100 : 0;
            const barColor = percent > 100 ? "bg-red-500" : percent >= 80 ? "bg-amber-500" : "bg-green-500";

            const inv = nextOpenInvoice(invoices, c.card_id, c.closing_day, c.due_day, today);
            const due = inv ? dueText(inv.daysLeft, "expense") : null;
            const href = inv ? `/cartoes/${c.card_id}?ano=${inv.year}&mes=${inv.month}` : `/cartoes/${c.card_id}`;

            return (
              <li
                key={c.card_id}
                className="animate-fade-up relative overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm transition hover:shadow-md dark:border-gray-800 dark:bg-gray-900"
              >
                <Link href={href} className="block">
                  <div className={`relative overflow-hidden bg-linear-to-br ${cardGradient(c.name)} p-5 text-white`}>
                    <div aria-hidden className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10" />
                    <div aria-hidden className="pointer-events-none absolute -bottom-12 right-10 h-32 w-32 rounded-full bg-white/5" />

                    <div className="relative flex items-center gap-2 pr-10">
                      <CreditCard className="h-5 w-5 shrink-0 opacity-90" />
                      <p className="truncate font-semibold">{c.name}</p>
                    </div>

                    <p className="relative mt-4 text-xs font-medium text-white/70">
                      {inv ? (
                        <>
                          Fatura de <span className="capitalize">{shortMonthLabel(inv.year, inv.month)}</span>
                        </>
                      ) : (
                        "Fatura"
                      )}
                    </p>
                    <p className="relative mt-0.5 text-3xl font-bold tracking-tight tabular-nums">
                      {formatBRL(inv?.remaining ?? 0)}
                    </p>

                    <div className="relative mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
                      {inv && due ? (
                        <span className={`rounded-full px-2.5 py-1 font-medium ${PILL[due.tone]}`}>{due.text}</span>
                      ) : (
                        <span className="rounded-full bg-white/20 px-2.5 py-1 font-medium">Sem fatura em aberto</span>
                      )}
                      <span className="text-white/70">
                        Fecha dia {c.closing_day} · Vence dia {c.due_day}
                      </span>
                    </div>
                  </div>

                  <div className="p-4">
                    <div className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${Math.min(Math.max(percent, 0), 100)}%` }}
                      />
                    </div>
                    <div className="mt-2 flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs">
                      <span className="text-gray-500">
                        Usado {formatBRL(used)} de {formatBRL(limit)}
                      </span>
                      {available < 0 ? (
                        <span className="font-medium text-red-600">
                          Limite excedido em {formatBRL(Math.abs(available))}
                        </span>
                      ) : (
                        <span className="font-medium">Disponível {formatBRL(available)}</span>
                      )}
                    </div>
                  </div>
                </Link>

                {/* Lixeira sobre o degradê: ícone claro */}
                <div className="absolute right-2 top-2 [&_button:hover]:bg-white/20 [&_button:hover]:text-white [&_button]:text-white/70">
                  <CardDeleteButton id={c.card_id} name={c.name} />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <details
        open={cards.length === 0}
        className="group overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900"
      >
        <summary className="flex cursor-pointer list-none items-center gap-3 p-4 font-semibold [&::-webkit-details-marker]:hidden">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400">
            <Plus className="h-5 w-5" />
          </span>
          Adicionar cartão
        </summary>
        <div className="border-t border-gray-100 p-4 dark:border-gray-800 sm:p-5">
          <NewCardForm />
        </div>
      </details>
    </div>
  );
}