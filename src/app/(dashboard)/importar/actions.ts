"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { MAX_IMPORT_ROWS } from "@/lib/finance/statement-import";
import { createClient } from "@/lib/supabase/server";

export type ImportResult = {
    success?: boolean;
    imported?: number;
    error?: string;
};

const dateSchema = z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida")
    .refine((value) => {
        const [y, m, d] = value.split("-").map(Number);
        const date = new Date(Date.UTC(y, m - 1, d));
        return (
            date.getUTCFullYear() === y &&
            date.getUTCMonth() === m - 1 &&
            date.getUTCDate() === d &&
            y >= 1990 &&
            y <= 2100
        );
    }, "Data inválida");

const rowSchema = z
    .object({
        date: dateSchema,
        description: z
            .string()
            .trim()
            .min(1, "Há um lançamento sem descrição.")
            .max(100, "Há uma descrição com mais de 100 caracteres."),
        amount: z
            .string()
            .regex(/^\d{1,12}(\.\d{1,2})?$/, "Há um lançamento com valor inválido.")
            .refine((value) => Number(value) > 0, "Há um lançamento com valor zerado."),
        type: z.enum(["income", "expense"], { message: "Tipo de lançamento inválido." }),
        category_id: z.string().uuid().nullable().optional(),
        installment_number: z.number().int().min(1).max(48).nullable().optional(),
        installments_count: z.number().int().min(1).max(48).nullable().optional(),
    })
    .refine(
        (row) => {
            const number = row.installment_number;
            const count = row.installments_count;
            if (number == null && count == null) return true;
            return (
                number != null &&
                count != null &&
                number >= 1 &&
                count >= 2 &&
                count <= 48 &&
                number <= count
            );
        },
        { message: "Há um lançamento com parcela inválida." }
    );

const rowsSchema = z
    .array(rowSchema)
    .min(1, "Selecione pelo menos um lançamento para importar.")
    .max(MAX_IMPORT_ROWS, `O limite é de ${MAX_IMPORT_ROWS} lançamentos por importação.`);

const payloadSchema = z.discriminatedUnion("mode", [
    z.object({
        mode: z.literal("account"),
        accountId: z.string().uuid("Conta inválida."),
        origin: z.enum(["ofx", "csv"]).optional(),
        rows: rowsSchema,
    }),
    z.object({
        mode: z.literal("card"),
        cardId: z.string().uuid("Cartão inválido."),
        invoiceYear: z.number().int().min(2000).max(2100),
        invoiceMonth: z.number().int().min(1).max(12),
        origin: z.enum(["ofx", "csv"]).optional(),
        rows: rowsSchema,
    }),
]);

function revalidateImport() {
    for (const path of [
        "/importar",
        "/lancamentos",
        "/dashboard",
        "/contas",
        "/a-pagar",
        "/a-pagar/fixas",
        "/cartoes",
        "/relatorios",
        "/orcamentos",
        "/metas",
    ]) {
        revalidatePath(path);
    }
    revalidatePath("/cartoes/[id]", "page");
}

/**
 * Importa os lançamentos revisados de um extrato (OFX/CSV) ou de uma fatura de cartão.
 * Tudo entra como pago (status "paid"), porque o extrato/fatura já é o realizado.
 */
export async function importStatement(payload: unknown): Promise<ImportResult> {
    const parsed = payloadSchema.safeParse(payload);
    if (!parsed.success) {
        return { error: parsed.error.issues[0]?.message ?? "Dados da importação inválidos." };
    }
    const data = parsed.data;
    const { rows, origin } = data;

    const supabase = await createClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { error: "Sessão expirada. Faça login novamente." };

    const targetRes =
        data.mode === "account"
            ? await supabase.from("financial_accounts").select("id").eq("id", data.accountId).maybeSingle()
            : await supabase.from("credit_cards").select("id").eq("id", data.cardId).maybeSingle();
    const categoriesRes = await supabase.from("categories").select("id, type");

    if (targetRes.error || categoriesRes.error) {
        const failed = targetRes.error ?? categoriesRes.error;
        console.error("importStatement/validate:", failed?.code, failed?.message);
        return { error: "Não foi possível validar os dados da importação. Tente novamente." };
    }
    if (!targetRes.data) {
        return {
            error:
                data.mode === "account"
                    ? "Conta não encontrada. Atualize a página e tente novamente."
                    : "Cartão não encontrado. Atualize a página e tente novamente.",
        };
    }

    const categoryTypes = new Map(
        ((categoriesRes.data ?? []) as { id: string; type: string }[]).map((c) => [c.id, c.type])
    );
    for (const row of rows) {
        if (data.mode === "card" && row.type !== "expense") {
            return { error: "Na fatura do cartão só é possível importar despesas." };
        }
        if (row.category_id && categoryTypes.get(row.category_id) !== row.type) {
            return { error: "Há uma categoria incompatível com o tipo de um lançamento. Revise a lista." };
        }
    }

    type TransactionInsert = {
        user_id: string;
        type: "income" | "expense";
        description: string;
        amount: string;
        transaction_date: string;
        category_id: string | null;
        status: "paid";
        source: "system";
        notes: string;
        account_id?: string;
        card_id?: string;
        purchase_date?: string;
        payment_method?: string;
        invoice_year?: number;
        invoice_month?: number;
        installment_number?: number | null;
        installments_count?: number | null;
    };

    const inserts: TransactionInsert[] =
        data.mode === "card"
            ? rows.map((row) => ({
                  user_id: user.id,
                  card_id: data.cardId,
                  type: "expense" as const,
                  description: row.description,
                  amount: row.amount, // string decimal, nunca float
                  transaction_date: row.date,
                  purchase_date: row.date,
                  category_id: row.category_id ?? null,
                  status: "paid" as const,
                  source: "system" as const,
                  payment_method: "credit_card",
                  notes: origin === "csv" ? "Importado de fatura CSV" : "Importado de fatura OFX",
                  invoice_year: data.invoiceYear,
                  invoice_month: data.invoiceMonth,
                  installment_number: row.installment_number ?? null,
                  installments_count: row.installments_count ?? null,
              }))
            : rows.map((row) => ({
                  user_id: user.id,
                  account_id: data.accountId,
                  type: row.type,
                  description: row.description,
                  amount: row.amount, // string decimal, nunca float
                  transaction_date: row.date,
                  category_id: row.category_id ?? null,
                  status: "paid" as const,
                  source: "system" as const,
                  notes: origin === "csv" ? "Importado de extrato CSV" : "Importado de extrato OFX",
              }));

    const CHUNK_SIZE = 200;
    let imported = 0;

    for (let i = 0; i < inserts.length; i += CHUNK_SIZE) {
        const chunk = inserts.slice(i, i + CHUNK_SIZE);
        const { data: inserted, error } = await supabase.from("transactions").insert(chunk).select("id");
        if (error) {
            console.error("importStatement:", error.code, error.message);
            if (imported > 0) {
                revalidateImport();
                return {
                    error: `Importamos ${imported} lançamentos, mas houve erro no restante. Confira a tela de lançamentos antes de tentar novamente.`,
                };
            }
            return { error: "Não foi possível importar os lançamentos. Tente novamente." };
        }
        imported += inserted?.length ?? chunk.length;
    }

    revalidateImport();
    return { success: true, imported };
}
