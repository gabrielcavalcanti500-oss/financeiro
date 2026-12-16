import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** Gera o que falta das contas fixas. Seguro chamar sempre (só cria o que ainda não existe). */
export async function ensureRecurring(supabase: Supabase) {
    const { error } = await supabase.rpc("generate_recurring_transactions", { p_months_ahead: 2 });
    if (error) console.error("ensureRecurring:", error.code, error.message);
}