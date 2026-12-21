"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ensureRecurring } from "@/lib/finance/recurring";
import { parseMoney } from "@/lib/finance/money";
import { createClient } from "@/lib/supabase/server";

export type ActionState = { error?: string; success?: boolean };

const idSchema = z.string().uuid();

function text(formData: FormData, name: string): string | undefined {
    const value = formData.get(name);
    if (typeof value !== "string") return undefined;
    const trimmed = value.trim();
    return trimmed === "" ? undefined : trimmed;
}

function revalidateAll() {
    for (const path of ["/a-pagar", "/a-pagar/fixas", "/dashboard", "/lancamentos", "/contas", "/cartoes", "/relatorios", "/orcamentos"]) {
        revalidatePath(path);
    }
    revalidatePath("/cartoes/[id]", "page");
}

/** Marca um lançamento pendente como pago (ou desfaz). O saldo só muda quando está pago. */
export async function setTransactionPaid(id: string, paid: boolean): Promise<ActionState> {
    if (!idSchema.safeParse(id).success) return { error: "Lançamento inválido." };

    const supabase = await createClient();
    const { data, error } = await supabase
        .from("transactions")
        .update({ status: paid ? "paid" : "pending" })
        .eq("id", id)
        .in("type", ["income", "expense"])
        .is("card_id", null)
        .select("id");

    if (error) {
        console.error("setTransactionPaid:", error.code, error.message);
        return { error: "Não foi possível atualizar o lançamento." };
    }
    if (!data || data.length === 0) return { error: "Lançamento não encontrado." };

    revalidateAll();
    return { success: true };
}

const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Mês inválido");

const recurringSchema = z.object({
    type: z.enum(["income", "expense"], { message: "Tipo inválido" }),
    description: z.string().min(1, "Informe a descrição").max(100, "Descrição muito longa"),
    day: z.coerce.number().int("Dia inválido").min(1, "Dia de cobrança: de 1 a 28").max(28, "Dia de cobrança: de 1 a 28"),
    category_id: z.string().uuid("Categoria inválida").optional(),
    account_id: z.string().uuid("Selecione a conta").optional(),
    card_id: z.string().uuid("Selecione o cartão").optional(),
    start: monthSchema,
    end: monthSchema.optional(),
});

export async function createRecurring(_prev: ActionState, formData: FormData): Promise<ActionState> {
    const payWith = text(formData, "pay_with") === "card" ? "card" : "account";

    const parsed = recurringSchema.safeParse({
        type: text(formData, "type"),
        description: text(formData, "description") ?? "",
        day: text(formData, "day"),
        category_id: text(formData, "category_id"),
        account_id: payWith === "account" ? text(formData, "account_id") : undefined,
        card_id: payWith === "card" ? text(formData, "card_id") : undefined,
        start: text(formData, "start"),
        end: text(formData, "end"),
    });
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    const d = parsed.data;

    if (payWith === "account" && !d.account_id) return { error: "Selecione a conta" };
    if (payWith === "card" && !d.card_id) return { error: "Selecione o cartão" };
    if (payWith === "card" && d.type !== "expense") return { error: "No cartão só é possível despesa." };
    if (d.end && d.end < d.start) return { error: "O mês final deve ser igual ou depois do inicial." };

    const amount = parseMoney(text(formData, "amount") ?? "");
    if (amount === null || Number(amount) <= 0) {
        return { error: "Valor inválido. Use o formato 89,90" };
    }

    const supabase = await createClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { error: "Sessão expirada. Faça login novamente." };

    // A categoria precisa ser do mesmo tipo (receita ou despesa).
    if (d.category_id) {
        const { data: category } = await supabase
            .from("categories")
            .select("type")
            .eq("id", d.category_id)
            .maybeSingle();
        if (!category || category.type !== d.type) {
            return { error: "Categoria incompatível com o tipo." };
        }
    }

    const { error } = await supabase.from("recurring_transactions").insert({
        user_id: user.id, // sempre da sessão
        type: d.type,
        description: d.description,
        amount, // string decimal, nunca float
        category_id: d.category_id ?? null,
        account_id: payWith === "account" ? (d.account_id ?? null) : null,
        card_id: payWith === "card" ? (d.card_id ?? null) : null,
        day_of_month: d.day,
        start_month: `${d.start}-01`,
        end_month: d.end ? `${d.end}-01` : null,
    });

    if (error) {
        console.error("createRecurring:", error.code, error.message);
        return { error: "Não foi possível salvar a conta fixa." };
    }

    // Já gera o que for devido agora (próximos 2 meses em conta; hoje em cartão).
    await ensureRecurring(supabase);

    revalidateAll();
    return { success: true };
}

/** Pausa ou retoma uma conta fixa. Ao pausar, remove as cobranças futuras ainda pendentes. */
export async function setRecurringActive(id: string, active: boolean): Promise<ActionState> {
    if (!idSchema.safeParse(id).success) return { error: "Conta fixa inválida." };

    const supabase = await createClient();
    const { data, error } = await supabase
        .from("recurring_transactions")
        .update({ is_active: active })
        .eq("id", id)
        .select("id");

    if (error) {
        console.error("setRecurringActive:", error.code, error.message);
        return { error: "Não foi possível atualizar a conta fixa." };
    }
    if (!data || data.length === 0) return { error: "Conta fixa não encontrada." };

    if (!active) {
        // Pausar também limpa o que ainda não foi pago deste mês em diante.
        const now = new Date();
        const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
        const { error: deleteError } = await supabase
            .from("transactions")
            .delete()
            .eq("recurring_id", id)
            .eq("status", "pending")
            .is("card_id", null)
            .gte("transaction_date", monthStart);
        if (deleteError) console.error("setRecurringActive/delete:", deleteError.code, deleteError.message);
    } else {
        await ensureRecurring(supabase);
    }

    revalidateAll();
    return { success: true };
}

export async function deleteRecurring(id: string): Promise<ActionState> {
    if (!idSchema.safeParse(id).success) return { error: "Conta fixa inválida." };

    const supabase = await createClient();
    const { error } = await supabase.rpc("delete_recurring", { p_id: id });

    if (error) {
        if (error.message.includes("RECURRING_NOT_FOUND")) return { error: "Conta fixa não encontrada." };
        console.error("deleteRecurring:", error.code, error.message);
        return { error: "Não foi possível excluir a conta fixa." };
    }

    revalidateAll();
    return { success: true };
}