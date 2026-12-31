import { notFound } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";
import { updateCardPurchase } from "@/app/(dashboard)/cartoes/actions";
import { sumMoney } from "@/lib/finance/money";
import { createClient } from "@/lib/supabase/server";
import { EditCardPurchaseForm } from "./edit-card-purchase-form";

export async function EditCardPurchaseContent({
    params,
}: {
    params: Promise<{ groupId: string }>;
}) {
    await connection();

    const { groupId } = await params;
    if (!z.string().uuid().safeParse(groupId).success) notFound();

    const supabase = await createClient();

    const [rowsRes, cardsRes, categoriesRes] = await Promise.all([
        supabase
            .from("transactions")
            .select("description, amount, purchase_date, installments_count, card_id, category_id, notes, installment_number")
            .eq("purchase_group_id", groupId)
            .eq("type", "expense")
            .order("installment_number"),
        supabase.from("credit_cards").select("id, name").order("name"),
        supabase.from("categories").select("id, name").eq("type", "expense").order("name"),
    ]);

    if (rowsRes.error || cardsRes.error || categoriesRes.error) {
        console.error("editar compra:", rowsRes.error ?? cardsRes.error ?? categoriesRes.error);
        return (
            <p className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                Não foi possível carregar a compra.
            </p>
        );
    }

    const rows = rowsRes.data ?? [];
    if (rows.length === 0) notFound(); // não existe ou não é do usuário

    const first = rows[0];
    const total = sumMoney(rows.map((r) => Number(r.amount)));

    return (
        <EditCardPurchaseForm
            action={updateCardPurchase.bind(null, groupId)}
            cards={cardsRes.data ?? []}
            categories={categoriesRes.data ?? []}
            initial={{
                description: first.description,
                total: total.toFixed(2).replace(".", ","),
                installments: first.installments_count ?? 1,
                date: first.purchase_date,
                cardId: first.card_id,
                categoryId: first.category_id ?? "",
                notes: first.notes ?? "",
            }}
            cancelHref={`/cartoes/${first.card_id}`}
        />
    );
}