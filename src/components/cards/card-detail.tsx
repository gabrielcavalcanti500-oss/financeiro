import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Check, Pencil, Plus, Settings2, Wallet } from "@/components/ui/icons";
import { z } from "zod";
import { DeleteTransactionButton } from "@/components/transactions/delete-transaction-button";
import { Collapsible } from "@/components/ui/collapsible";
import { nextOpenInvoice, type InvoiceRow } from "@/lib/finance/card-invoices";
import { categoryIcon } from "@/lib/finance/category-icons";
import {
  dayLabel,
  formatDateBR,
  invoiceClosingISO,
  invoiceDueISO,
  invoiceMonthFor,
  todayISO,
} from "@/lib/finance/dates";
import { formatBRL, sumMoney } from "@/lib/finance/money";
import { isMissingAccountLinkError } from "@/lib/supabase/schema-errors";
import { createClient } from "@/lib/supabase/server";
import { panelClass } from "@/lib/ui/form-styles";
import { CardFace } from "./card-face";
import { DeleteCardPanel } from "./delete-card-panel";
import { DeletePurchaseButton } from "./delete-purchase-button";
import { EditCardForm } from "./edit-card-form";
import { InvoiceStrip } from "./invoice-strip";
import { PayInvoiceForm } from "./pay-invoice-form";
import { PurchaseForm } from "./purchase-form";

type SearchParams = Promise<{ ano?: string; mes?: string }>;

type Item = {
  id: string;
  description: string;
  amount: number | string;
  purchase_date: string;
  installment_number: number | null;
  installments_count: number | null;
  purchase_group_id: string | null;
  category: { name: string; color: string } | null;
};

type Payment = {
  id: string;
  amount: number | string;
  transaction_date: string;
  account: { name: string } | null;
};

const BADGE = {
  gray: "bg-white/10 text-sky-100",
  green: "bg-emerald-400/25 text-emerald-100",
  blue: "bg-sky-400/25 text-sky-100",
  amber: "bg-amber-300/25 text-amber-100",
  red: "bg-rose-400/25 text-rose-100",
} as const;

function invoiceStatus(today: string, closing: string, due: string, total: number, remaining: number) {
  if (Math.round(total * 100) === 0) return { label: "Sem compras", tone: "gray" as const };
  if (Math.round(remaining * 100) <= 0) return { label: "Paga", tone: "green" as const };
  if (today < closing) return { label: "Aberta", tone: "blue" as const };
  if (today > due) return { label: "Vencida", tone: "red" as const };
  return { label: "Fechada", tone: "amber" as const };
}

export async function CardDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: SearchParams;
}) {
  await connection();

  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const query = await searchParams;

  const supabase = await createClient();

  type CardSummary = {
    card_id: string;
    name: string;
    credit_limit: number | string;
    closing_day: number;
    due_day: number;
    used: number | string;
    available: number | string;
    account_id: string | null;
    account_name: string | null;
  };

  const cardRes = await supabase
    .from("card_summary")
    .select("card_id, name, credit_limit, closing_day, due_day, used, available, account_id, account_name")
    .eq("card_id", id)
    .maybeSingle();

  let card = cardRes.data as CardSummary | null;
  if (cardRes.error) {
    if (!isMissingAccountLinkError(cardRes.error)) {
      console.error("cartao:", cardRes.error.code, cardRes.error.message);
      return (
        <p className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          Não foi possível carregar o cartão.
        </p>
      );
    }
    // Migration de vínculo ainda não aplicada: carrega o cartão sem a conta vinculada.
    const fallback = await supabase
      .from("card_summary")
      .select("card_id, name, credit_limit, closing_day, due_day, used, available")
      .eq("card_id", id)
      .maybeSingle();
    if (fallback.error) {
      console.error("cartao:", fallback.error.code, fallback.error.message);
      return (
        <p className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          Não foi possível carregar o cartão.
        </p>
      );
    }
    card = fallback.data
      ? ({ ...fallback.data, account_id: null, account_name: null } as CardSummary)
      : null;
  }
  if (!card) notFound(); // não existe ou não é do usuário

  const today = todayISO();
  const ano = Number(query.ano);
  const mes = Number(query.mes);
  const valid =
    Number.isInteger(ano) && ano >= 2000 && ano <= 2100 && Number.isInteger(mes) && mes >= 1 && mes <= 12;
  const { year, month } = valid ? { year: ano, month: mes } : invoiceMonthFor(today, card.closing_day);

  const [accountsRes, categoriesRes, invoicesRes, itemsRes, paymentsRes] = await Promise.all([
    supabase.from("financial_accounts").select("id, name, is_archived").order("name"),
    supabase.from("categories").select("id, name").eq("type", "expense").order("name"),
    supabase.from("card_invoices").select("card_id, invoice_year, invoice_month, total, paid").eq("card_id", id),
    supabase
      .from("transactions")
      .select(
        "id, description, amount, purchase_date, installment_number, installments_count, purchase_group_id, category:categories(name, color)"
      )
      .eq("card_id", id)
      .eq("type", "expense")
      .eq("invoice_year", year)
      .eq("invoice_month", month)
      .order("purchase_date", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("transactions")
      .select("id, amount, transaction_date, account:financial_accounts!transactions_account_id_fkey(name)")
      .eq("card_id", id)
      .eq("type", "card_payment")
      .eq("invoice_year", year)
      .eq("invoice_month", month)
      .order("transaction_date", { ascending: false }),
  ]);

  const failed = accountsRes.error ?? categoriesRes.error ?? invoicesRes.error ?? itemsRes.error ?? paymentsRes.error;
  if (failed) {
    console.error("cartao detalhe:", failed.code, failed.message);
    return (
      <p className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
        Não foi possível carregar a fatura.
      </p>
    );
  }

  const items = (itemsRes.data ?? []) as unknown as Item[];
  const payments = (paymentsRes.data ?? []) as unknown as Payment[];
  const allInvoices = (invoicesRes.data ?? []) as InvoiceRow[];

  const allAccounts = (accountsRes.data ?? []) as { id: string; name: string; is_archived: boolean }[];
  const activeAccounts = allAccounts
    .filter((a) => !a.is_archived)
    .map((a) => ({ id: a.id, name: a.name }));
  const editAccounts = allAccounts
    .filter((a) => !a.is_archived || a.id === card.account_id)
    .map((a) => ({ id: a.id, name: a.name, archived: a.is_archived }));
  const defaultAccountId =
    card.account_id && activeAccounts.some((a) => a.id === card.account_id) ? card.account_id : null;
  const defaultAccountName = defaultAccountId
    ? activeAccounts.find((a) => a.id === defaultAccountId)?.name ?? null
    : null;

  // Fatura escolhida
  const current = allInvoices.find((i) => i.invoice_year === year && i.invoice_month === month);
  const total = Number(current?.total ?? 0);
  const paid = Number(current?.paid ?? 0);
  const remaining = sumMoney([total, -paid]);

  const closingISO = invoiceClosingISO(year, month, card.closing_day);
  const dueISO = invoiceDueISO(year, month, card.closing_day, card.due_day);
  const status = invoiceStatus(today, closingISO, dueISO, total, remaining);

  const totalCents = Math.round(total * 100);
  const paidPercent = totalCents > 0 ? Math.min((Math.round(paid * 100) / totalCents) * 100, 100) : 0;

  // Pontinhos da faixa de meses (só do ano exibido)
  const marks: Record<number, "open" | "paid"> = {};
  for (const i of allInvoices) {
    if (i.invoice_year !== year || Math.round(Number(i.total) * 100) === 0) continue;
    marks[i.invoice_month] =
      Math.round(sumMoney([Number(i.total), -Number(i.paid)]) * 100) > 0 ? "open" : "paid";
  }

  // O cartão no topo mostra a próxima fatura em aberto, não a que está sendo vista.
  const nextInvoice = nextOpenInvoice(allInvoices, id, card.closing_day, card.due_day, today);

  // Para onde foi a fatura (por categoria)
  const byCategory = new Map<string, { name: string; color: string; cents: number }>();
  for (const t of items) {
    const name = t.category?.name ?? "Sem categoria";
    const entry = byCategory.get(name) ?? { name, color: t.category?.color ?? "#94a3b8", cents: 0 };
    entry.cents += Math.round(Number(t.amount) * 100);
    byCategory.set(name, entry);
  }
  const composition = [...byCategory.values()].sort((a, b) => b.cents - a.cents);
  const compositionTotal = composition.reduce((acc, c) => acc + c.cents, 0);

  // Extrato por dia da compra
  const days: { date: string; items: Item[]; cents: number }[] = [];
  for (const t of items) {
    const last = days[days.length - 1];
    const cents = Math.round(Number(t.amount) * 100);
    if (last && last.date === t.purchase_date) {
      last.items.push(t);
      last.cents += cents;
    } else {
      days.push({ date: t.purchase_date, items: [t], cents });
    }
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[22rem_minmax(0,1fr)] lg:grid-rows-[auto_auto_1fr] lg:items-start lg:gap-x-6">
      {/* Cartão */}
      <div className="min-w-0 space-y-3 lg:col-start-1 lg:row-start-1">
        <CardFace
          name={card.name}
          closingDay={card.closing_day}
          dueDay={card.due_day}
          limit={Number(card.credit_limit)}
          used={Number(card.used)}
          available={Number(card.available)}
          invoice={nextInvoice}
        />
        {card.account_id && card.account_name ? (
          <Link
            href="/contas"
            className="flex items-center gap-2 rounded-2xl border border-brand-950/[0.06] bg-brand-50/70 px-3.5 py-2.5 text-xs font-medium text-brand-700 backdrop-blur-xl transition hover:bg-brand-100/80 dark:border-brand-400/20 dark:bg-brand-500/10 dark:text-brand-300 dark:hover:bg-brand-500/15"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-500/15">
              <Wallet className="h-4 w-4 shrink-0" />
            </span>
            <span className="min-w-0 flex-1 truncate">
              Conta vinculada: {card.account_name} · o saldo só muda ao pagar a fatura
            </span>
          </Link>
        ) : (
          <p className="flex items-center gap-2 rounded-2xl border border-dashed border-brand-950/15 bg-white/50 px-3.5 py-2.5 text-xs text-slate-500 backdrop-blur-xl dark:border-white/15 dark:bg-white/[0.02] dark:text-gray-400">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-500/10 text-brand-600 dark:text-brand-300">
              <Wallet className="h-4 w-4 shrink-0" />
            </span>
            Sem conta vinculada. Escolha uma em “Editar cartão”.
          </p>
        )}
      </div>

      {/* Fatura (no PC, a coluna da direita) */}
      <div className="min-w-0 space-y-5 lg:col-start-2 lg:row-span-3 lg:row-start-1">
        <InvoiceStrip cardId={id} year={year} month={month} marks={marks} />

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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-sky-100/75">
                Fecha em {formatDateBR(closingISO)} · Vence em {formatDateBR(dueISO)}
              </p>
              <span className={`rounded-full px-3 py-1 text-[11px] font-semibold backdrop-blur ${BADGE[status.tone]}`}>
                {status.label}
              </span>
            </div>

            <p className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-sky-100/65">
              Total da fatura
            </p>
            <p className="mt-0.5 text-3xl font-extrabold tracking-tight tabular-nums sm:text-4xl">
              {formatBRL(total)}
            </p>

            <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/12">
              <div
                className="h-full rounded-full bg-linear-to-r from-[#7cc9ff] to-[#27cd8a] transition-all"
                style={{ width: `${paidPercent}%` }}
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="flex items-center gap-2 font-semibold text-emerald-200">
                <span className="h-2 w-2 rounded-full bg-emerald-300" />
                Pago {formatBRL(paid)}
              </span>
              <span className="font-semibold text-white">Restante {formatBRL(remaining)}</span>
            </div>
          </div>
        </section>

        {Math.round(remaining * 100) > 0 && (
          <Collapsible icon={Wallet} title="Pagar esta fatura">
            <PayInvoiceForm
              cardId={id}
              year={year}
              month={month}
              accounts={activeAccounts}
              defaultAccountId={defaultAccountId}
              defaultAccountName={defaultAccountName}
              defaultAmount={remaining.toFixed(2).replace(".", ",")}
              defaultDate={today}
            />
          </Collapsible>
        )}

        {composition.length > 0 && (
          <section className={panelClass}>
            <h2 className="text-sm font-bold tracking-tight">Para onde foi a fatura</h2>
            <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-brand-950/[0.06] dark:bg-white/[0.08]">
              {composition.map((c) => (
                <div
                  key={c.name}
                  title={`${c.name}: ${formatBRL(c.cents / 100)}`}
                  style={{ width: `${(c.cents / compositionTotal) * 100}%`, backgroundColor: c.color }}
                />
              ))}
            </div>
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
              {composition.slice(0, 5).map((c) => (
                <li key={c.name} className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: c.color }} />
                  <span className="font-semibold text-slate-700 dark:text-gray-200">{c.name}</span>
                  <span className="text-slate-500 dark:text-gray-400">
                    {((c.cents / compositionTotal) * 100).toFixed(0)}%
                  </span>
                </li>
              ))}
              {composition.length > 5 && (
                <li className="text-slate-500 dark:text-gray-400">+{composition.length - 5} categorias</li>
              )}
            </ul>
          </section>
        )}

        {/* Extrato por dia */}
        <section>
          <h2 className="flex items-center gap-2 px-1 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-gray-400">
            Compras da fatura
            {items.length > 0 && (
              <span className="rounded-full bg-brand-500/10 px-2 py-0.5 text-[10px] font-bold tracking-normal text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                {items.length}
              </span>
            )}
          </h2>
          {items.length === 0 ? (
            <p className="mt-2 rounded-[1.75rem] border border-dashed border-brand-950/15 bg-white/70 p-6 text-center text-sm text-slate-500 shadow-[0_24px_60px_-38px_rgba(15,50,95,0.35)] backdrop-blur-xl dark:border-white/15 dark:bg-gray-900/60 dark:text-gray-400">
              Nenhuma compra nesta fatura.
            </p>
          ) : (
            <div className="mt-2 space-y-4">
              {days.map((d) => (
                <div key={d.date}>
                  <p className="flex items-center justify-between px-2 pb-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-gray-400">
                    <span>{dayLabel(d.date, today)}</span>
                    <span className="normal-case tabular-nums">−{formatBRL(d.cents / 100)}</span>
                  </p>
                  <ul className="divide-y divide-brand-950/[0.05] overflow-hidden rounded-[1.5rem] border border-brand-950/[0.06] bg-white/85 shadow-[0_24px_60px_-38px_rgba(15,50,95,0.45)] backdrop-blur-xl dark:divide-white/[0.05] dark:border-white/[0.07] dark:bg-gray-900/80">
                    {d.items.map((t) => {
                      const Icon = categoryIcon(t.category?.name ?? "");
                      const color = t.category?.color ?? "#94a3b8";
                      return (
                        <li
                          key={t.id}
                          className="relative flex items-center gap-3 py-3 pl-4 pr-2 transition hover:bg-brand-50/50 dark:hover:bg-white/[0.04]"
                        >
                          <span
                            aria-hidden
                            className="absolute bottom-3 left-0 top-3 w-1 rounded-r-full"
                            style={{ backgroundColor: color }}
                          />
                          <span
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                            style={{ backgroundColor: `${color}26`, color }}
                          >
                            <Icon className="h-5 w-5" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-semibold">
                              {t.description}
                              {t.installments_count && t.installments_count > 1 && (
                                <span className="ml-2 rounded bg-brand-500/10 px-1.5 py-0.5 text-xs font-normal text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                                  {t.installment_number}/{t.installments_count}
                                </span>
                              )}
                            </p>
                            <p className="truncate text-xs text-slate-500 dark:text-gray-400">
                              {t.category?.name ?? "Sem categoria"}
                            </p>
                          </div>
                          <span className="shrink-0 text-sm font-bold tabular-nums text-rose-600 dark:text-rose-400 sm:text-base">
                            −{formatBRL(Number(t.amount))}
                          </span>
                          {t.purchase_group_id ? (
                            <div className="flex shrink-0 items-center">
                              <Link
                                href={`/cartoes/compra/${t.purchase_group_id}/editar`}
                                aria-label={`Editar ${t.description}`}
                                className="rounded-lg p-2 text-slate-400 transition hover:bg-brand-50 hover:text-brand-700 dark:hover:bg-white/[0.06] dark:hover:text-brand-300"
                              >
                                <Pencil className="h-4 w-4" />
                              </Link>
                              <DeletePurchaseButton groupId={t.purchase_group_id} />
                            </div>
                          ) : (
                            <div className="flex shrink-0 items-center">
                              <DeleteTransactionButton id={t.id} />
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>

        {payments.length > 0 && (
          <section>
            <h2 className="px-1 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-gray-400">
              Pagamentos
            </h2>
            <ul className="mt-2 divide-y divide-brand-950/[0.05] overflow-hidden rounded-[1.5rem] border border-brand-950/[0.06] bg-white/85 shadow-[0_24px_60px_-38px_rgba(15,50,95,0.45)] backdrop-blur-xl dark:divide-white/[0.05] dark:border-white/[0.07] dark:bg-gray-900/80">
              {payments.map((p) => (
                <li key={p.id} className="flex items-center gap-3 p-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
                    <Check className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">Pagamento</p>
                    <p className="text-xs text-slate-500 dark:text-gray-400">
                      {formatDateBR(p.transaction_date)} • {p.account?.name ?? "Conta"}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-bold tabular-nums text-emerald-600 dark:text-emerald-400 sm:text-base">
                    {formatBRL(Number(p.amount))}
                  </span>
                  <DeleteTransactionButton id={p.id} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {/* Ações do cartão (no PC, abaixo do cartão, na coluna da esquerda) */}
      <div className="min-w-0 space-y-5 lg:col-start-1 lg:row-start-2">
        <Collapsible icon={Plus} title="Nova compra no cartão">
          <PurchaseForm
            cardId={id}
            categories={(categoriesRes.data ?? []) as { id: string; name: string }[]}
            defaultDate={today}
          />
        </Collapsible>

        <Collapsible icon={Settings2} title="Editar cartão">
          <EditCardForm
            id={id}
            name={card.name}
            creditLimit={Number(card.credit_limit)}
            closingDay={card.closing_day}
            dueDay={card.due_day}
            accountId={card.account_id}
            accounts={editAccounts}
          />
        </Collapsible>
      </div>

      <div className="min-w-0 lg:col-start-1 lg:row-start-3">
        <DeleteCardPanel id={id} name={card.name} />
      </div>
    </div>
  );
}