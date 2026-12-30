import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Check, Pencil, Plus, Settings2, Wallet } from "lucide-react";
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
  gray: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
  green: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400",
  blue: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400",
  amber: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400",
  red: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400",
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
        <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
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
        <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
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
      <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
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
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[22rem_minmax(0,1fr)] lg:grid-rows-[auto_auto_1fr] lg:items-start lg:gap-x-6">      {/* Cartão */}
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
            className="flex items-center gap-2 rounded-2xl border border-green-200/70 bg-green-50/70 px-3 py-2 text-xs font-medium text-green-700 transition hover:bg-green-100 dark:border-green-900 dark:bg-green-950/40 dark:text-green-400 dark:hover:bg-green-950"
          >
            <Wallet className="h-4 w-4 shrink-0" />
            <span className="min-w-0 flex-1 truncate">
              Conta vinculada: {card.account_name} · o saldo só muda ao pagar a fatura
            </span>
          </Link>
        ) : (
          <p className="flex items-center gap-2 rounded-2xl border border-dashed border-gray-300 px-3 py-2 text-xs text-gray-500 dark:border-gray-700">
            <Wallet className="h-4 w-4 shrink-0" />
            Sem conta vinculada. Escolha uma em “Editar cartão”.
          </p>
        )}
      </div>

      {/* Fatura (no PC, a coluna da direita) */}
      <div className="min-w-0 space-y-5 lg:col-start-2 lg:row-span-3 lg:row-start-1">
        <InvoiceStrip cardId={id} year={year} month={month} marks={marks} />

        <section className={panelClass}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-gray-500">
              Fecha em {formatDateBR(closingISO)} · Vence em {formatDateBR(dueISO)}
            </p>
            <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${BADGE[status.tone]}`}>
              {status.label}
            </span>
          </div>

          <p className="mt-4 text-xs font-medium text-gray-500">Total da fatura</p>
          <p className="text-3xl font-bold tracking-tight tabular-nums">{formatBRL(total)}</p>

          <div className="mt-4 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
            <div className="h-full rounded-full bg-green-500 transition-all" style={{ width: `${paidPercent}%` }} />
          </div>
          <div className="mt-2 flex justify-between text-sm">
            <span className="text-green-600 dark:text-green-400">Pago {formatBRL(paid)}</span>
            <span className="font-semibold">Restante {formatBRL(remaining)}</span>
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
            <h2 className="font-semibold">Para onde foi a fatura</h2>
            <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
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
                  <span className="font-medium">{c.name}</span>
                  <span className="text-gray-500">{((c.cents / compositionTotal) * 100).toFixed(0)}%</span>
                </li>
              ))}
              {composition.length > 5 && <li className="text-gray-500">+{composition.length - 5} categorias</li>}
            </ul>
          </section>
        )}

        {/* Extrato por dia */}
        <section>
          <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-gray-500">Compras da fatura</h2>
          {items.length === 0 ? (
            <p className="mt-2 rounded-3xl border border-dashed border-gray-300 p-6 text-center text-sm text-gray-500 dark:border-gray-700">
              Nenhuma compra nesta fatura.
            </p>
          ) : (
            <div className="mt-2 space-y-4">
              {days.map((d) => (
                <div key={d.date}>
                  <p className="flex items-center justify-between px-2 pb-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                    <span>{dayLabel(d.date, today)}</span>
                    <span className="normal-case tabular-nums">−{formatBRL(d.cents / 100)}</span>
                  </p>
                  <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-900">
                    {d.items.map((t) => {
                      const Icon = categoryIcon(t.category?.name ?? "");
                      const color = t.category?.color ?? "#94a3b8";
                      return (
                        <li key={t.id} className="relative flex items-center gap-3 py-3 pl-4 pr-2">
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
                            <p className="truncate font-medium">
                              {t.description}
                              {t.installments_count && t.installments_count > 1 && (
                                <span className="ml-2 rounded bg-gray-100 px-1.5 py-0.5 text-xs font-normal text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                                  {t.installment_number}/{t.installments_count}
                                </span>
                              )}
                            </p>
                            <p className="truncate text-xs text-gray-500">{t.category?.name ?? "Sem categoria"}</p>
                          </div>
                          <span className="shrink-0 font-semibold tabular-nums text-red-600 dark:text-red-400">
                            −{formatBRL(Number(t.amount))}
                          </span>
                          {t.purchase_group_id ? (
                            <div className="flex shrink-0 items-center">
                              <Link
                                href={`/cartoes/compra/${t.purchase_group_id}/editar`}
                                aria-label={`Editar ${t.description}`}
                                className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800"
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
            <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-gray-500">Pagamentos</h2>
            <ul className="mt-2 divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-900">
              {payments.map((p) => (
                <li key={p.id} className="flex items-center gap-3 p-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400">
                    <Check className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">Pagamento</p>
                    <p className="text-xs text-gray-500">
                      {formatDateBR(p.transaction_date)} • {p.account?.name ?? "Conta"}
                    </p>
                  </div>
                  <span className="shrink-0 font-semibold tabular-nums text-green-600 dark:text-green-400">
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