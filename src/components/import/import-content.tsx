import { CircleAlert } from "@/components/ui/icons";
import { connection } from "next/server";
import { todayISO } from "@/lib/finance/dates";
import { moneyToCents, type StatementType } from "@/lib/finance/statement-import";
import { createClient } from "@/lib/supabase/server";
import {
    ImportView,
    type ImportAccount,
    type ImportCard,
    type ImportCategory,
    type ImportHistoryTx,
} from "./import-view";

type DbHistory = {
    id: string;
    description: string;
    amount: number | string;
    transaction_date: string;
    purchase_date: string | null;
    type: StatementType;
    category_id: string | null;
    account_id: string | null;
    card_id: string | null;
    installment_number: number | null;
    installments_count: number | null;
};

type DbRecurring = {
    description: string;
    amount: number | string;
    type: StatementType;
};

export async function ImportContent({ initialCardId }: { initialCardId?: string } = {}) {
    await connection();

    const supabase = await createClient();
    const [accountsRes, cardsRes, categoriesRes, historyRes, recurringRes] = await Promise.all([
        supabase
            .from("financial_accounts")
            .select("id, name, type")
            .eq("is_archived", false)
            .order("name"),
        supabase.from("credit_cards").select("id, name, closing_day, due_day").order("name"),
        supabase.from("categories").select("id, name, type, color").order("name"),
        supabase
            .from("transactions")
            .select(
                "id, description, amount, transaction_date, purchase_date, type, category_id, account_id, card_id, " +
                    "installment_number, installments_count"
            )
            .in("type", ["income", "expense"])
            .order("transaction_date", { ascending: false })
            .order("created_at", { ascending: false })
            .limit(2000),
        supabase
            .from("recurring_transactions")
            .select("description, amount, type")
            .eq("is_active", true),
    ]);

    const failed = accountsRes.error ?? cardsRes.error ?? categoriesRes.error ?? historyRes.error;
    if (failed) {
        console.error("importar:", failed.code, failed.message);
        return (
            <div className="flex items-start gap-3 rounded-3xl border border-rose-200/70 bg-rose-50 p-5 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
                <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" />
                <p>Não foi possível carregar os dados para a importação. Tente novamente.</p>
            </div>
        );
    }
    if (recurringRes.error) {
        // Não bloqueia a importação: sem essa lista só deixamos de evitar sugestões repetidas.
        console.error("importar/recorrentes:", recurringRes.error.code, recurringRes.error.message);
    }

    const accounts = (accountsRes.data ?? []) as ImportAccount[];
    const cards = (cardsRes.data ?? []) as ImportCard[];
    const categories = (categoriesRes.data ?? []) as ImportCategory[];

    const history: ImportHistoryTx[] = ((historyRes.data ?? []) as unknown as DbHistory[]).map((t) => {
        const abs = Math.abs(moneyToCents(Number(t.amount)));
        return {
            id: t.id,
            description: t.description,
            date: t.card_id ? (t.purchase_date ?? t.transaction_date) : t.transaction_date,
            cents: t.type === "income" ? abs : -abs,
            type: t.type,
            categoryId: t.category_id,
            accountId: t.account_id,
            cardId: t.card_id,
            installmentsCount: t.installments_count,
        };
    });

    const existingRecurring = ((recurringRes.data ?? []) as unknown as DbRecurring[]).map((r) => ({
        description: r.description,
        cents: Math.abs(moneyToCents(Number(r.amount))),
        type: r.type,
    }));

    return (
        <ImportView
            accounts={accounts}
            cards={cards}
            categories={categories}
            history={history}
            existingRecurring={existingRecurring}
            today={todayISO()}
            initialCardId={initialCardId}
        />
    );
}
