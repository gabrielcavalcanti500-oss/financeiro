"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { currentYearMonth, todayISO } from "@/lib/finance/dates";
import { formatBRL, parseMoney } from "@/lib/finance/money";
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
    revalidatePath("/metas");
    revalidatePath("/dashboard");
}

const goalSchema = z.object({
    name: z.string().trim().min(2, "Informe o nome da meta").max(60, "Nome muito longo"),
    deadline: z
        .string()
        .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Mês inválido")
        .optional(),
});

export async function createGoal(_prev: ActionState, formData: FormData): Promise<ActionState> {
    const parsed = goalSchema.safeParse({
        name: formData.get("name"),
        deadline: text(formData, "deadline"),
    });
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    const d = parsed.data;

    const target = parseMoney(text(formData, "target") ?? "");
    if (target === null || Number(target) <= 0) {
        return { error: "Valor da meta inválido. Use o formato 5000,00" };
    }

    if (d.deadline) {
        const { year, month } = currentYearMonth();
        const current = `${year}-${String(month).padStart(2, "0")}`;
        if (d.deadline < current) return { error: "O prazo não pode ser um mês que já passou." };
    }

    const supabase = await createClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { error: "Sessão expirada. Faça login novamente." };

    const { error } = await supabase.from("goals").insert({
        user_id: user.id, // sempre da sessão
        name: d.name,
        target_amount: target, // string decimal, nunca float
        deadline_month: d.deadline ? `${d.deadline}-01` : null,
    });

    if (error) {
        console.error("createGoal:", error.code, error.message);
        return { error: "Não foi possível criar a meta." };
    }

    revalidateAll();
    return { success: true };
}

export async function addGoalContribution(
    goalId: string,
    rawAmount: string,
    kind: "deposit" | "withdraw"
): Promise<ActionState> {
    if (!idSchema.safeParse(goalId).success) return { error: "Meta inválida." };
    if (kind !== "deposit" && kind !== "withdraw") return { error: "Operação inválida." };

    const amount = parseMoney(rawAmount);
    if (amount === null || Number(amount) <= 0) {
        return { error: "Valor inválido. Use o formato 150,00" };
    }

    const supabase = await createClient();
    const { error } = await supabase.rpc("add_goal_contribution", {
        p_goal_id: goalId,
        p_amount: kind === "withdraw" ? `-${amount}` : amount,
        p_date: todayISO(),
        p_note: null,
    });

    if (error) {
        const insufficient = error.message.match(/INSUFFICIENT_GOAL_BALANCE:(-?\d+(?:\.\d+)?)/);
        if (insufficient) {
            return { error: `Você só tem ${formatBRL(Number(insufficient[1]))} guardado nesta meta.` };
        }
        if (error.message.includes("GOAL_NOT_FOUND")) return { error: "Meta não encontrada." };
        console.error("addGoalContribution:", error.code, error.message);
        return { error: "Não foi possível registrar o valor." };
    }

    revalidateAll();
    return { success: true };
}

export async function deleteGoal(id: string): Promise<ActionState> {
    if (!idSchema.safeParse(id).success) return { error: "Meta inválida." };

    const supabase = await createClient();
    // O RLS garante que só é possível excluir metas do próprio usuário.
    const { error } = await supabase.from("goals").delete().eq("id", id);

    if (error) {
        console.error("deleteGoal:", error.code, error.message);
        return { error: "Não foi possível excluir a meta." };
    }

    revalidateAll();
    return { success: true };
}