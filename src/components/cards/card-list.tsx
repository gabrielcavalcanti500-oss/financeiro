import Link from "next/link";
import { connection } from "next/server";
import { CalendarClock, CreditCard, Plus, Receipt, Wallet } from "lucide-react";
import { nextOpenInvoice, type InvoiceRow, type NextInvoice } from "@/lib/finance/card-invoices";
import { formatDateBR, todayISO } from "@/lib/finance/dates";
import { DUE_TONE_CLASS, dueText } from "@/lib/finance/due";
import { formatBRL, sumMoney } from "@/lib/finance/money";
import { createClient } from "@/lib/supabase/server";
import { CardFace } from "./card-face";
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

export async function CardList() {
  await connection();

  const supabase = await createClient();
  const today = todayISO();

  const [cardsRes, invoicesRes, accountsRes] = await Promise.all([
    supabase
      .from("card_summary")
      .select("card_id, name, credit_limit, closing_day, due_day, used, available")
      .order("name"),
    supabase.from("card_invoices").select("card_id, invoice_year, invoice_month, total, paid"),
    supabase.from("financial_accounts").select("id, name").eq("is_archived", false).order("name"),
  ]);

  if (cardsRes.error || invoicesRes.error || accountsRes.error) {
    const err = cardsRes.error ?? invoicesRes.error ?? accountsRes.error;
    console.error("cartoes:", err?.code, err?.message);
    return (
      <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
        Não foi possível carregar os cartões. Verifique se a migration foi aplicada.
      </p>
    );
  }

  const cards = (cardsRes.data ?? []) as Row[];
  const invoices = (invoicesRes.data ?? []) as InvoiceRow[];
  const accounts = (accountsRes.data ?? []) as { id: string; name: string }[];

  const rows = cards.map((c) => ({
    c,
    inv: nextOpenInvoice(invoices, c.card_id, c.closing_day, c.due_day, today) as NextInvoice | null,
  }));

  const totalOpen = sumMoney(rows.map((r) => r.inv?.remaining ?? 0));
  const totalLimit = sumMoney(cards.map((c) => Number(c.credit_limit)));
  const totalAvailable = sumMoney(cards.map((c) => Number(c.available)));
  const nextDue = rows
    .filter((r) => r.inv)
    .sort((a, b) => (a.inv!.dueISO < b.inv!.dueISO ? -1 : a.inv!.dueISO > b.inv!.dueISO ? 1 : 0))[0];
  const nextDueInfo = nextDue?.inv ? dueText(nextDue.inv.daysLeft, "expense") : null;

  return (
    <div className="space-y-5">
      {cards.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-3 sm:gap-5">
          <div className="animate-fade-up relative overflow-hidden rounded-3xl bg-linear-to-br from-gray-900 via-gray-900 to-green-950 p-5 text-white shadow-xl shadow-black/10 ring-1 ring-white/5">
            <div aria-hidden className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/5" />
            <p className="relative flex items-center gap-2 text-xs font-medium text-gray-400">
              <Receipt className="h-4 w-4" />
              A pagar nas faturas
            </p>
            <p className="relative mt-1.5 text-2xl font-bold tracking-tight tabular-nums">{formatBRL(totalOpen)}</p>
            <p className="relative mt-1 text-xs text-gray-400">Próxima fatura de cada cartão</p>
          </div>

          <div className="animate-fade-up rounded-3xl border border-gray-200/80 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <p className="flex items-center gap-2 text-xs font-medium text-gray-500">
              <Wallet className="h-4 w-4" />
              Limite disponível
            </p>
            <p
              className={`mt-1.5 text-2xl font-bold tracking-tight tabular-nums ${totalAvailable < 0 ? "text-red-600 dark:text-red-400" : ""
                }`}
            >
              {formatBRL(totalAvailable)}
            </p>
            <p className="mt-1 text-xs text-gray-500">de {formatBRL(totalLimit)} no total</p>
          </div>

          <div className="animate-fade-up rounded-3xl border border-gray-200/80 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <p className="flex items-center gap-2 text-xs font-medium text-gray-500">
              <CalendarClock className="h-4 w-4" />
              Próximo vencimento
            </p>
            {nextDue?.inv && nextDueInfo ? (
              <>
                <p className="mt-1.5 truncate text-2xl font-bold tracking-tight tabular-nums">
                  {formatDateBR(nextDue.inv.dueISO).slice(0, 5)}
                </p>
                <p className="mt-1 truncate text-xs text-gray-500">
                  {nextDue.c.name} · <span className={DUE_TONE_CLASS[nextDueInfo.tone]}>{nextDueInfo.text}</span>
                </p>
              </>
            ) : (
              <>
                <p className="mt-1.5 text-2xl font-bold tracking-tight text-green-600 dark:text-green-400">Em dia</p>
                <p className="mt-1 text-xs text-gray-500">Nenhuma fatura em aberto</p>
              </>
            )}
          </div>
        </div>
      )}

      {cards.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-gray-300 p-8 text-center dark:border-gray-700">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400">
            <CreditCard className="h-6 w-6" />
          </span>
          <p className="mt-3 font-semibold">Nenhum cartão ainda</p>
          <p className="mt-1 text-sm text-gray-500">Cadastre o primeiro abaixo para acompanhar faturas e limite.</p>
        </div>
      ) : (
        <>
          {/* Celular: cartões empilhados como numa carteira. Tablet e PC: grade. */}
          <ul className="flex flex-col md:grid md:grid-cols-2 md:gap-5 xl:grid-cols-3">
            {rows.map(({ c, inv }) => {
              const href = inv ? `/cartoes/${c.card_id}?ano=${inv.year}&mes=${inv.month}` : `/cartoes/${c.card_id}`;
              return (
                <li key={c.card_id} className="animate-fade-up -mt-36 first:mt-0 md:mt-0 md:first:mt-0">
                  <Link
                    href={href}
                    aria-label={`Abrir a fatura do cartão ${c.name}`}
                    className="block rounded-3xl transition active:scale-[0.99] md:hover:-translate-y-0.5"
                  >
                    <CardFace
                      name={c.name}
                      closingDay={c.closing_day}
                      dueDay={c.due_day}
                      limit={Number(c.credit_limit)}
                      used={Number(c.used)}
                      available={Number(c.available)}
                      invoice={inv}
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
          {cards.length > 1 && (
            <p className="text-center text-xs text-gray-500 md:hidden">Toque em um cartão para abrir a fatura</p>
          )}
        </>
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
          <NewCardForm accounts={accounts} />
        </div>
      </details>
    </div>
  );
}