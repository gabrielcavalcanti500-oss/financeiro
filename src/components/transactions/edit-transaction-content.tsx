import { notFound } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";
import { updateTransaction } from "@/app/(dashboard)/lancamentos/actions";
import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/finance/dates";
import { EditLaunchForm, type EditInitial } from "./edit-launch-form";

export async function EditTransactionContent({ params }: { params: Promise<{ id: string }> }) {
  await connection();

  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();

  const supabase = await createClient();

  const [txRes, accountsRes, categoriesRes] = await Promise.all([
    supabase
      .from("transactions")
      .select(
        "id, type, description, amount, transaction_date, status, account_id, transfer_account_id, category_id, payment_method, notes, card_id"
      )
      .eq("id", id)
      .maybeSingle(),
    supabase.from("financial_accounts").select("id, name, is_archived").order("name"),
    supabase.from("categories").select("id, name, type, color").order("name"),
  ]);

  if (txRes.error || accountsRes.error || categoriesRes.error) {
    console.error("editar lancamento:", txRes.error ?? accountsRes.error ?? categoriesRes.error);
    return (
      <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
        Não foi possível carregar o lançamento.
      </p>
    );
  }

  const tx = txRes.data;
  if (!tx) notFound(); // não existe ou não pertence ao usuário (o RLS esconde)
  if (tx.type === "card_payment" || tx.card_id) notFound();

  const [year, month] = tx.transaction_date.split("-");

  // Contas arquivadas só aparecem se este lançamento já usa uma delas.
  const accounts = (accountsRes.data ?? [])
    .filter(
      (a: { id: string; is_archived: boolean }) =>
        !a.is_archived || a.id === tx.account_id || a.id === tx.transfer_account_id
    )
    .map((a: { id: string; name: string }) => ({ id: a.id, name: a.name }));

  const initial: EditInitial = {
    type: tx.type as EditInitial["type"],
    description: tx.description,
    amount: Number(tx.amount).toFixed(2).replace(".", ","),
    date: tx.transaction_date,
    accountId: tx.account_id ?? "",
    transferAccountId: tx.transfer_account_id ?? "",
    categoryId: tx.category_id ?? "",
    paymentMethod: tx.payment_method ?? "",
    notes: tx.notes ?? "",
    paid: tx.status === "paid",
  };

  return (
    <EditLaunchForm
      accounts={accounts}
      categories={(categoriesRes.data ?? []) as { id: string; name: string; type: "income" | "expense"; color: string }[]}
      today={todayISO()}
      action={updateTransaction.bind(null, id)}
      initial={initial}
      cancelHref={`/lancamentos?ano=${Number(year)}&mes=${Number(month)}`}
    />
  );
}