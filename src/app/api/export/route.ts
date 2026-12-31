import { NextResponse } from "next/server";
import { csvDate, csvMoney, csvMonth, toCsv, type CsvColumn } from "@/lib/export/csv";
import { todayISO } from "@/lib/finance/dates";
import { ACCOUNT_TYPE_LABELS, PAYMENT_METHOD_LABELS } from "@/lib/finance/labels";
import { isMissingAccountLinkError } from "@/lib/supabase/schema-errors";
import { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

type QueryResult = {
    data: unknown;
    error: { message: string; code?: string } | null;
};

/** Busca todas as linhas em páginas de 1000 (limite padrão do PostgREST). */
async function fetchAll<T>(
    query: (from: number, to: number) => PromiseLike<QueryResult>
): Promise<T[]> {
    const pageSize = 1000;
    const rows: T[] = [];
    for (let from = 0; ; from += pageSize) {
        const { data, error } = await query(from, from + pageSize - 1);
        if (error) throw error;
        const batch = (data ?? []) as T[];
        rows.push(...batch);
        if (batch.length < pageSize) break;
    }
    return rows;
}

type RelationName = { name: string } | { name: string }[] | null;

function relationName(value: RelationName | undefined): string {
    if (!value) return "";
    const first = Array.isArray(value) ? value[0] : value;
    return first?.name ?? "";
}

const TRANSACTION_TYPE_LABELS: Record<string, string> = {
    income: "Receita",
    expense: "Despesa",
    transfer: "Transferência",
    card_payment: "Pagamento de fatura",
};

const CATEGORY_TYPE_LABELS: Record<string, string> = {
    income: "Receita",
    expense: "Despesa",
};

// =========================================================
// Backup completo (JSON)
// =========================================================

const BACKUP_TABLES = [
    { key: "accounts", table: "financial_accounts" },
    { key: "categories", table: "categories" },
    { key: "cards", table: "credit_cards" },
    { key: "transactions", table: "transactions" },
    { key: "recurring", table: "recurring_transactions" },
    { key: "budgets", table: "budgets" },
    { key: "goals", table: "goals" },
    { key: "goalContributions", table: "goal_contributions" },
] as const;

async function buildBackup(supabase: Supabase, user: { id: string; email?: string | null }) {
    const profileQuery = supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

    const tableQueries = BACKUP_TABLES.map(({ table }) =>
        fetchAll<Record<string, unknown>>((from, to) =>
            supabase
                .from(table)
                .select("*")
                .order("created_at", { ascending: true })
                .order("id", { ascending: true })
                .range(from, to)
        )
    );

    const [profileRes, ...tables] = await Promise.all([profileQuery, ...tableQueries]);
    if (profileRes.error) throw profileRes.error;

    const data: Record<string, unknown> = { profile: profileRes.data ?? null };
    const counts: Record<string, number> = {};
    BACKUP_TABLES.forEach(({ key }, index) => {
        data[key] = tables[index];
        counts[key] = tables[index].length;
    });

    return {
        app: "konfipei",
        version: 1,
        exportedAt: new Date().toISOString(),
        user: { id: user.id, email: user.email ?? null },
        counts,
        data,
    };
}

// =========================================================
// CSV
// =========================================================

const CSV_DATASETS = ["transactions", "accounts", "categories", "recurring", "cards"] as const;
type CsvDataset = (typeof CSV_DATASETS)[number];

function isCsvDataset(value: string | null): value is CsvDataset {
    return value !== null && (CSV_DATASETS as readonly string[]).includes(value);
}

const CSV_FILE_SLUGS: Record<CsvDataset, string> = {
    transactions: "lancamentos",
    accounts: "contas",
    categories: "categorias",
    recurring: "contas-fixas",
    cards: "cartoes",
};

type TransactionCsvRow = {
    transaction_date: string;
    description: string;
    amount: number | string;
    type: string;
    status: string;
    payment_method: string | null;
    notes: string | null;
    invoice_year: number | null;
    invoice_month: number | null;
    installment_number: number | null;
    installments_count: number | null;
    account: RelationName;
    transfer_account: RelationName;
    category: RelationName;
    card: RelationName;
};

async function buildTransactionsCsv(supabase: Supabase): Promise<string> {
    const rows = await fetchAll<TransactionCsvRow>((from, to) =>
        supabase
            .from("transactions")
            .select(
                "transaction_date, description, amount, type, status, payment_method, notes, " +
                    "invoice_year, invoice_month, installment_number, installments_count, " +
                    "account:financial_accounts!transactions_account_id_fkey(name), " +
                    "transfer_account:financial_accounts!transactions_transfer_account_id_fkey(name), " +
                    "category:categories(name), card:credit_cards(name)"
            )
            .order("transaction_date", { ascending: true })
            .order("created_at", { ascending: true })
            .order("id", { ascending: true })
            .range(from, to)
    );

    const columns: CsvColumn<TransactionCsvRow>[] = [
        { header: "Data", value: (row) => csvDate(row.transaction_date) },
        { header: "Descrição", value: (row) => row.description },
        {
            header: "Valor",
            value: (row) => {
                const amount = Number(row.amount);
                if (!Number.isFinite(amount)) return "";
                return csvMoney(row.type === "income" ? amount : -amount, true);
            },
        },
        { header: "Tipo", value: (row) => TRANSACTION_TYPE_LABELS[row.type] ?? row.type },
        { header: "Status", value: (row) => (row.status === "paid" ? "Pago" : "Pendente") },
        { header: "Conta", value: (row) => relationName(row.account) },
        { header: "Categoria", value: (row) => relationName(row.category) },
        { header: "Cartão", value: (row) => relationName(row.card) },
        {
            header: "Forma de pagamento",
            value: (row) =>
                row.payment_method
                    ? (PAYMENT_METHOD_LABELS[row.payment_method] ?? row.payment_method)
                    : "",
        },
        { header: "Observações", value: (row) => row.notes ?? "" },
        { header: "Conta de destino", value: (row) => relationName(row.transfer_account) },
        {
            header: "Fatura",
            value: (row) =>
                row.invoice_year && row.invoice_month
                    ? `${String(row.invoice_month).padStart(2, "0")}/${row.invoice_year}`
                    : "",
        },
        {
            header: "Parcela",
            value: (row) =>
                row.installment_number && row.installments_count
                    ? `${row.installment_number}/${row.installments_count}`
                    : "",
        },
    ];

    return toCsv(rows, columns);
}

type AccountCsvRow = {
    name: string;
    type: string;
    initial_balance: number | string;
    is_archived: boolean;
    created_at: string;
};

async function buildAccountsCsv(supabase: Supabase): Promise<string> {
    const rows = await fetchAll<AccountCsvRow>((from, to) =>
        supabase
            .from("financial_accounts")
            .select("name, type, initial_balance, is_archived, created_at")
            .order("name", { ascending: true })
            .order("id", { ascending: true })
            .range(from, to)
    );

    const columns: CsvColumn<AccountCsvRow>[] = [
        { header: "Nome", value: (row) => row.name },
        { header: "Tipo", value: (row) => ACCOUNT_TYPE_LABELS[row.type] ?? row.type },
        { header: "Saldo inicial", value: (row) => csvMoney(row.initial_balance, true) },
        { header: "Arquivada", value: (row) => (row.is_archived ? "Sim" : "Não") },
        { header: "Criada em", value: (row) => csvDate(row.created_at) },
    ];

    return toCsv(rows, columns);
}

type CategoryCsvRow = {
    name: string;
    type: string;
    color: string;
    is_default: boolean;
};

async function buildCategoriesCsv(supabase: Supabase): Promise<string> {
    const rows = await fetchAll<CategoryCsvRow>((from, to) =>
        supabase
            .from("categories")
            .select("name, type, color, is_default")
            .order("type", { ascending: true })
            .order("name", { ascending: true })
            .order("id", { ascending: true })
            .range(from, to)
    );

    const columns: CsvColumn<CategoryCsvRow>[] = [
        { header: "Nome", value: (row) => row.name },
        { header: "Tipo", value: (row) => CATEGORY_TYPE_LABELS[row.type] ?? row.type },
        { header: "Cor", value: (row) => row.color },
        { header: "Padrão", value: (row) => (row.is_default ? "Sim" : "Não") },
    ];

    return toCsv(rows, columns);
}

type RecurringCsvRow = {
    description: string;
    amount: number | string;
    type: string;
    day_of_month: number;
    start_month: string;
    end_month: string | null;
    is_active: boolean;
    account: RelationName;
    card: RelationName;
    category: RelationName;
};

async function buildRecurringCsv(supabase: Supabase): Promise<string> {
    const rows = await fetchAll<RecurringCsvRow>((from, to) =>
        supabase
            .from("recurring_transactions")
            .select(
                "description, amount, type, day_of_month, start_month, end_month, is_active, " +
                    "account:financial_accounts(name), card:credit_cards(name), category:categories(name)"
            )
            .order("description", { ascending: true })
            .order("id", { ascending: true })
            .range(from, to)
    );

    const columns: CsvColumn<RecurringCsvRow>[] = [
        { header: "Descrição", value: (row) => row.description },
        { header: "Valor", value: (row) => csvMoney(row.amount) },
        { header: "Tipo", value: (row) => CATEGORY_TYPE_LABELS[row.type] ?? row.type },
        { header: "Dia do mês", value: (row) => row.day_of_month },
        { header: "Início", value: (row) => csvMonth(row.start_month) },
        { header: "Fim", value: (row) => (row.end_month ? csvMonth(row.end_month) : "") },
        { header: "Ativa", value: (row) => (row.is_active ? "Sim" : "Não") },
        { header: "Conta", value: (row) => relationName(row.account) },
        { header: "Cartão", value: (row) => relationName(row.card) },
        { header: "Categoria", value: (row) => relationName(row.category) },
    ];

    return toCsv(rows, columns);
}

type CardCsvRow = {
    name: string;
    credit_limit: number | string;
    closing_day: number;
    due_day: number;
    account?: RelationName;
};

async function buildCardsCsv(supabase: Supabase): Promise<string> {
    let rows: CardCsvRow[];
    try {
        rows = await fetchAll<CardCsvRow>((from, to) =>
            supabase
                .from("credit_cards")
                .select("name, credit_limit, closing_day, due_day, account:financial_accounts(name)")
                .order("name", { ascending: true })
                .order("id", { ascending: true })
                .range(from, to)
        );
    } catch (error) {
        if (!isMissingAccountLinkError(error as { code?: string | null; message?: string | null })) throw error;
        // Migration de vínculo ainda não aplicada: exporta os cartões sem a coluna de conta.
        rows = await fetchAll<CardCsvRow>((from, to) =>
            supabase
                .from("credit_cards")
                .select("name, credit_limit, closing_day, due_day")
                .order("name", { ascending: true })
                .order("id", { ascending: true })
                .range(from, to)
        );
    }

    const columns: CsvColumn<CardCsvRow>[] = [
        { header: "Nome", value: (row) => row.name },
        { header: "Limite", value: (row) => csvMoney(row.credit_limit) },
        { header: "Dia de fechamento", value: (row) => row.closing_day },
        { header: "Dia de vencimento", value: (row) => row.due_day },
        { header: "Conta vinculada", value: (row) => relationName(row.account) },
    ];

    return toCsv(rows, columns);
}

const CSV_BUILDERS: Record<CsvDataset, (supabase: Supabase) => Promise<string>> = {
    transactions: buildTransactionsCsv,
    accounts: buildAccountsCsv,
    categories: buildCategoriesCsv,
    recurring: buildRecurringCsv,
    cards: buildCardsCsv,
};

function fileResponse(body: string, contentType: string, filename: string): Response {
    return new Response(body, {
        headers: {
            "Content-Type": contentType,
            "Content-Disposition": `attachment; filename="${filename}"`,
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
        },
    });
}

export async function GET(request: Request) {
    const url = new URL(request.url);
    const format = url.searchParams.get("format") ?? "json";
    const dataset = url.searchParams.get("dataset");

    if (format !== "json" && format !== "csv") {
        return NextResponse.json({ error: "Formato de exportação inválido." }, { status: 400 });
    }
    if (format === "csv" && !isCsvDataset(dataset)) {
        return NextResponse.json({ error: "Conjunto de dados inválido." }, { status: 400 });
    }

    try {
        const supabase = await createClient();
        const {
            data: { user },
        } = await supabase.auth.getUser();
        if (!user) {
            return NextResponse.json({ error: "Sessão expirada. Faça login novamente." }, { status: 401 });
        }

        const date = todayISO();

        if (format === "json") {
            const backup = await buildBackup(supabase, user);
            return fileResponse(
                JSON.stringify(backup, null, 2),
                "application/json; charset=utf-8",
                `konfipei-backup-${date}.json`
            );
        }

        const csv = await CSV_BUILDERS[dataset as CsvDataset](supabase);
        return fileResponse(
            csv,
            "text/csv; charset=utf-8",
            `konfipei-${CSV_FILE_SLUGS[dataset as CsvDataset]}-${date}.csv`
        );
    } catch (error) {
        console.error("export:", error);
        return NextResponse.json(
            { error: "Não foi possível gerar a exportação. Tente novamente." },
            { status: 500 }
        );
    }
}
