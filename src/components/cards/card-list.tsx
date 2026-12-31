import Link from "next/link";
import { connection } from "next/server";
import { ChevronDown, CreditCard, Plus, Receipt } from "@/components/ui/icons";
import { nextOpenInvoice, type InvoiceRow, type NextInvoice } from "@/lib/finance/card-invoices";
import { formatDateBR, todayISO } from "@/lib/finance/dates";
import { dueText } from "@/lib/finance/due";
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
      <p className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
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
  const totalUsed = sumMoney(cards.map((c) => Number(c.used)));
  const totalAvailable = sumMoney(cards.map((c) => Number(c.available)));
  const availableCents = Math.round(totalAvailable * 100);
  const limitCents = Math.round(totalLimit * 100);
  const availablePct = limitCents > 0 ? Math.min(Math.max((availableCents / limitCents) * 100, 0), 100) : 0;
  const nextDue = rows
    .filter((r) => r.inv)
    .sort((a, b) => (a.inv!.dueISO < b.inv!.dueISO ? -1 : a.inv!.dueISO > b.inv!.dueISO ? 1 : 0))[0];
  const nextDueInfo = nextDue?.inv ? dueText(nextDue.inv.daysLeft, "expense") : null;

  return (
    <div className="space-y-6">
      {cards.length > 0 && (
        <section
          className="animate-fade-up relative overflow-hidden rounded-[2rem] p-5 text-white shadow-[0_30px_65px_-30px_rgba(12,22,42,0.75)] ring-1 ring-white/10 sm:p-6"
          style={{ backgroundImage: "linear-gradient(130deg, #111d35 0%, #162b4d 48%, #0b4f5c 100%)" }}
        >
          <div
            aria-hidden
            className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[#169ff0]/35 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-28 left-1/4 h-56 w-56 rounded-full bg-[#10c47c]/25 blur-3xl"
          />

          <div className="relative">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-sky-100/70">
                <Receipt className="h-4 w-4" />
                Total a pagar nas faturas
              </p>
              <span className="shrink-0 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-sky-100/85 backdrop-blur">
                {cards.length} {cards.length === 1 ? "cartão" : "cartões"}
              </span>
            </div>

            <p className="mt-1.5 text-[1.8rem] font-extrabold tracking-tight tabular-nums sm:text-[2.15rem]">
              {formatBRL(totalOpen)}
            </p>
            <p className="mt-0.5 text-xs text-sky-100/65">Soma das próximas faturas em aberto de cada cartão</p>

            {/* Barra de limite: parte disponível em destaque */}
            <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-white/12">
              <div
                className="h-full rounded-full bg-linear-to-r from-[#7cc9ff] to-[#27cd8a]"
                style={{ width: `${availablePct}%` }}
              />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <div className="min-w-0 rounded-2xl border border-white/10 bg-white/[0.06] px-3 py-2.5 backdrop-blur sm:px-4 sm:py-3">
                <p className="flex items-center gap-2 text-xs font-semibold text-sky-100/75">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-300" />
                  Limite disponível
                </p>
                <p
                  className="mt-1 truncate text-[15px] font-bold tabular-nums text-white sm:text-lg"
                  title={formatBRL(totalAvailable)}
                >
                  {formatBRL(totalAvailable)}
                </p>
                <p className="text-[11px] leading-snug text-sky-100/60">
                  de {formatBRL(totalLimit)} · usado {formatBRL(totalUsed)}
                </p>
              </div>
              <div className="min-w-0 rounded-2xl border border-white/10 bg-white/[0.06] px-3 py-2.5 backdrop-blur sm:px-4 sm:py-3">
                <p className="flex items-center gap-2 text-xs font-semibold text-sky-100/75">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-sky-300" />
                  Próximo vencimento
                </p>
                {nextDue?.inv && nextDueInfo ? (
                  <>
                    <p className="mt-1 truncate text-[15px] font-bold tabular-nums text-white sm:text-lg">
                      {formatDateBR(nextDue.inv.dueISO).slice(0, 5)}
                    </p>
                    <p className="text-[11px] leading-snug text-sky-100/60">
                      {nextDue.c.name} · {nextDueInfo.text}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="mt-1 text-[15px] font-bold text-emerald-200 sm:text-lg">Em dia</p>
                    <p className="truncate text-[11px] text-sky-100/60">Nenhuma fatura em aberto</p>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {cards.length === 0 ? (
        <div className="rounded-[2rem] border border-dashed border-brand-950/15 bg-white/70 p-8 text-center shadow-[0_24px_60px_-38px_rgba(15,50,95,0.35)] backdrop-blur-xl dark:border-white/15 dark:bg-gray-900/60">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-linear-to-br from-brand-500 to-emerald-500 text-white shadow-[0_14px_28px_-12px_rgba(22,159,240,0.85)]">
            <CreditCard className="h-7 w-7" />
          </span>
          <p className="mt-4 text-base font-bold">Nenhum cartão ainda</p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-slate-500 dark:text-gray-400">
            Cadastre o primeiro abaixo para acompanhar faturas, limite e compras.
          </p>
        </div>
      ) : (
        <section>
          <div className="mb-3 flex items-center justify-between gap-3 px-1">
            <h2 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-gray-400">
              Seus cartões
              <span className="rounded-full bg-brand-500/10 px-2 py-0.5 text-[10px] font-bold tracking-normal text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                {cards.length}
              </span>
            </h2>
            <p className="hidden text-xs text-slate-500 dark:text-gray-400 md:block">
              Abra um cartão para ver a fatura
            </p>
          </div>

          {/* Celular: cartões empilhados como numa carteira. Tablet e PC: grade. */}
          <ul className="flex flex-col md:grid md:grid-cols-2 md:gap-5 xl:grid-cols-3">
            {rows.map(({ c, inv }) => {
              const href = inv ? `/cartoes/${c.card_id}?ano=${inv.year}&mes=${inv.month}` : `/cartoes/${c.card_id}`;
              return (
                <li key={c.card_id} className="animate-fade-up -mt-32 first:mt-0 md:mt-0 md:first:mt-0">
                  <Link
                    href={href}
                    aria-label={`Abrir a fatura do cartão ${c.name}`}
                    className="block rounded-[1.9rem] transition active:scale-[0.99] md:hover:-translate-y-1"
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
            <p className="mt-3 text-center text-xs text-slate-500 dark:text-gray-400 md:hidden">
              Toque em um cartão para abrir a fatura
            </p>
          )}
        </section>
      )}

      <details
        id="adicionar-cartao"
        open={cards.length === 0}
        className="group scroll-mt-24 overflow-hidden rounded-[1.75rem] border border-brand-950/[0.06] bg-white/85 shadow-[0_24px_60px_-38px_rgba(15,50,95,0.45)] backdrop-blur-xl dark:border-white/[0.07] dark:bg-gray-900/80"
      >
        <summary className="flex cursor-pointer list-none items-center gap-3 p-4 font-semibold transition hover:bg-brand-50/40 dark:hover:bg-white/[0.03] [&::-webkit-details-marker]:hidden">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/12 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
            <Plus className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block">Adicionar cartão</span>
            <span className="block text-xs font-normal text-slate-500 dark:text-gray-400">
              Limite, fechamento, vencimento e conta vinculada
            </span>
          </span>
          <ChevronDown className="h-5 w-5 shrink-0 text-slate-400 transition group-open:rotate-180" />
        </summary>
        <div className="border-t border-brand-950/[0.06] p-4 dark:border-white/[0.06] sm:p-5">
          <NewCardForm accounts={accounts} />
        </div>
      </details>
    </div>
  );
}
