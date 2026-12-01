import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Check, CreditCard, Pencil, Plus, Settings2, Wallet } from "lucide-react";
import { z } from "zod";
import { Collapsible } from "@/components/ui/collapsible";
import { DeleteTransactionButton } from "@/components/transactions/delete-transaction-button";
import { categoryIcon } from "@/lib/finance/category-icons";
import { cardGradient } from "@/lib/finance/card-style";
import {
  formatDateBR,
  invoiceClosingISO,
  invoiceDueISO,
  invoiceMonthFor,
  todayISO,
} from "@/lib/finance/dates";
import { formatBRL, sumMoney } from "@/lib/finance/money";
import { createClient } from "@/lib/supabase/server";
import { panelClass } from "@/lib/ui/form-styles";
import { DeletePurchaseButton } from "./delete-purchase-button";
import { EditCardForm } from "./edit-card-form";
import { InvoiceNav } from "./invoice-nav";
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

const LIST =
  "divide-y divide-gray-100 overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-900";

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

  const cardRes = await supabase
    .from("card_summary")
    .select("card_id, name, credit_limit, closing_day, due_day, used, available")
    .eq("card_id", id)
    .maybeSingle();

  if (cardRes.error) {
    console.error("cartao:", cardRes.error.code, cardRes.error.message);
    return (
      <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
        Não foi possível carregar o cartão.
      </p>
    );
  }
  const card = cardRes.data;
  if (!card) notFound(); // não existe ou não é do usuário

  const today = todayISO();
  const ano = Number(query.ano);
  const mes = Number(query.mes);
  const valid =
    Number.isInteger(ano) && ano >= 2000 && ano <= 2100 && Number.isInteger(mes) && mes >= 1 && mes <= 12;
  const { year, month } = valid ? { year: ano, month: mes } : invoiceMonthFor(today, card.closing_day);

  const [accountsRes, categoriesRes, invoiceRes, itemsRes, paymentsRes] = await Promise.all([
    supabase.from("financial_accounts").select("id, name").eq("is_archived", false).order("name"),
    supabase.from("categories").select("id, name").eq("type", "expense").order("name"),
    supabase
      .from("card_invoices")
      .select("total, paid")
      .eq("card_id", id)
      .eq("invoice_year", year)
      .eq("invoice_month", month)
      .maybeSingle(),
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

  const failed = accountsRes.error ?? categoriesRes.error ?? invoiceRes.error ?? itemsRes.error ?? paymentsRes.error;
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

  const total = Number(invoiceRes.data?.total ?? 0);
  const paid = Number(invoiceRes.data?.paid ?? 0);
  const remaining = sumMoney([total, -paid]);

  const closingISO = invoiceClosingISO(year, month, card.closing_day);
  const dueISO = invoiceDueISO(year, month, card.closing_day, card.due_day);
  const status = invoiceStatus(today, closingISO, dueISO, total, remaining);

  const limit = Number(card.credit_limit);
  const used = Number(card.used);
  const available = Number(card.available);
  const limitCents = Math.round(limit * 100);
  const usedCents = Math.round(used * 100);
  const percent = limitCents > 0 ? (usedCents / limitCents) * 100 : 0;
  const heroBar = percent > 100 ? "bg-red-300" : percent >= 80 ? "bg-amber-300" : "bg-white";

  const totalCents = Math.round(total * 100);
  const paidPercent = totalCents > 0 ? Math.min((Math.round(paid * 100) / totalCents) * 100, 100) : 0;

  return (
    <div className="space-y-5">
      {/* Cartão */}
      <section
        className={`relative overflow-hidden rounded-3xl bg-linear-to-br ${cardGradient(card.name)} p-5 text-white shadow-lg shadow-black/10`}
      >
        <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
        <div aria-hidden className="pointer-events-none absolute -bottom-16 right-12 h-40 w-40 rounded-full bg-white/5" />

        <div className="relative flex items-center justify-between gap-2">
          <p className="flex min-w-0 items-center gap-2 font-semibold">
            <CreditCard className="h-5 w-5 shrink-0" />
            <span className="truncate">{card.name}</span>
          </p>
          <span className="shrink-0 text-xs text-white/70">
            Fecha dia {card.closing_day} · Vence dia {card.due_day}
          </span>
        </div>

        <p className="relative mt-5 text-xs font-medium text-white/70">
          {available < 0 ? "Limite excedido em" : "Disponível"}
        </p>
        <p className="relative mt-0.5 text-3xl font-bold tracking-tight tabular-nums">
          {formatBRL(Math.abs(available))}
        </p>

        <div className="relative mt-4 h-2 overflow-hidden rounded-full bg-white/20">
          <div className={`h-full rounded-full ${heroBar}`} style={{ width: `${Math.min(Math.max(percent, 0), 100)}%` }} />
        </div>
        <div className="relative mt-2 flex justify-between text-xs text-white/80">
          <span>Usado {formatBRL(used)}</span>
          <span>Limite {formatBRL(limit)}</span>
        </div>
      </section>

      {/* Ações */}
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
          creditLimit={limit}
          closingDay={card.closing_day}
          dueDay={card.due_day}
        />
      </Collapsible>

      {/* Fatura */}
      <InvoiceNav cardId={id} year={year} month={month} />

      <section className={panelClass}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-gray-500">
            Fecha em {formatDateBR(closingISO)} · Vence em {formatDateBR(dueISO)}
          </p>
          <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${BADGE[status.tone]}`}>{status.label}</span>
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
            accounts={(accountsRes.data ?? []) as { id: string; name: string }[]}
            defaultAmount={remaining.toFixed(2).replace(".", ",")}
            defaultDate={today}
          />
        </Collapsible>
      )}

      <section>
        <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-gray-500">Compras da fatura</h2>
        {items.length === 0 ? (
          <p className="mt-2 rounded-3xl border border-dashed border-gray-300 p-6 text-center text-sm text-gray-500 dark:border-gray-700">
            Nenhuma compra nesta fatura.
          </p>
        ) : (
          <ul className={`mt-2 ${LIST}`}>
            {items.map((t) => {
              const Icon = categoryIcon(t.category?.name ?? "");
              const color = t.category?.color ?? "#94a3b8";
              return (
                <li key={t.id} className="flex items-center gap-3 p-4">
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
                    <p className="truncate text-xs text-gray-500">
                      {formatDateBR(t.purchase_date)} • {t.category?.name ?? "Sem categoria"}
                    </p>
                  </div>
                  <span className="shrink-0 font-semibold tabular-nums text-red-600 dark:text-red-400">
                    −{formatBRL(Number(t.amount))}
                  </span>
                  {t.purchase_group_id && (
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
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {payments.length > 0 && (
        <section>
          <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-gray-500">Pagamentos</h2>
          <ul className={`mt-2 ${LIST}`}>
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
  );
}