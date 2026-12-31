import { sumMoney } from "@/lib/finance/money";

export type TxRow = {
    id: string;
    type: "income" | "expense" | "transfer" | "card_payment";
    description: string;
    amount: number | string;
    transaction_date: string;
    status: "paid" | "pending";
    card_id: string | null;
    purchase_group_id: string | null;
    installment_number: number | null;
    installments_count: number | null;
    account: { name: string; type: string } | null;
    transfer_account: { name: string; type: string } | null;
    category: { name: string; color: string } | null;
    card: { name: string } | null;
};

export type DayGroup = { date: string; items: TxRow[] };

export const AMOUNT_STYLE = {
    income: { color: "text-emerald-600 dark:text-emerald-400", sign: "+" },
    expense: { color: "text-rose-600 dark:text-rose-400", sign: "−" },
    transfer: { color: "text-slate-500 dark:text-gray-400", sign: "" },
    card_payment: { color: "text-slate-500 dark:text-gray-400", sign: "−" },
} as const;

/** Cor da faixa lateral de cada tipo. */
export const RAIL: Record<TxRow["type"], string> = {
    income: "#10c47c",
    expense: "#f43f5e",
    transfer: "#94a3b8",
    card_payment: "#64748b",
};

/** Agrupa por dia, respeitando a ordem em que a lista já vem. */
export function groupByDay(items: TxRow[]): DayGroup[] {
    const groups: DayGroup[] = [];
    for (const t of items) {
        const last = groups[groups.length - 1];
        if (last && last.date === t.transaction_date) last.items.push(t);
        else groups.push({ date: t.transaction_date, items: [t] });
    }
    return groups;
}

export function isCardExpense(t: TxRow) {
    return t.type === "expense" && t.card_id !== null;
}

export function isInstallment(t: TxRow) {
    return isCardExpense(t) && (t.installments_count ?? 1) > 1;
}

/** Para onde vai o toque na linha: edição do lançamento ou da compra no cartão (pagamento de fatura não edita). */
export function editHref(t: TxRow): string | null {
    if (isCardExpense(t)) return t.purchase_group_id ? `/cartoes/compra/${t.purchase_group_id}/editar` : null;
    if (t.type === "card_payment") return null;
    return `/lancamentos/${t.id}/editar`;
}

/** Texto de "onde" (conta ou cartão) e o nome usado para o selo do banco. */
export function placeOf(t: TxRow): { label: string; markName?: string; markType?: string } {
    if (t.type === "transfer") {
        return { label: `${t.account?.name ?? "?"} → ${t.transfer_account?.name ?? "?"}` };
    }
    if (t.type === "card_payment") {
        return {
            label: `Fatura ${t.card?.name ?? "cartão"} · ${t.account?.name ?? "conta"}`,
            markName: t.card?.name,
        };
    }
    if (isCardExpense(t)) {
        return { label: `Cartão ${t.card?.name ?? ""}`.trim(), markName: t.card?.name };
    }
    return {
        label: t.account?.name ?? "Sem conta",
        markName: t.account?.name,
        markType: t.account?.type,
    };
}

export function showsCategory(t: TxRow) {
    return t.type === "income" || t.type === "expense";
}

/** Entradas menos saídas do dia (transferências e pagamento de fatura não contam). */
export function dayNet(items: TxRow[]): number {
    return sumMoney(
        items.map((t) => (t.type === "income" ? Number(t.amount) : t.type === "expense" ? -Number(t.amount) : 0))
    );
}