import { connection } from "next/server";
import { Plus, Target } from "@/components/ui/icons";
import { Collapsible } from "@/components/ui/collapsible";
import { currentYearMonth, shortMonthLabel } from "@/lib/finance/dates";
import { formatBRL, sumMoney } from "@/lib/finance/money";
import { createClient } from "@/lib/supabase/server";
import { GoalCard } from "./goal-card";
import { GoalForm } from "./goal-form";

type GoalRow = {
    goal_id: string;
    name: string;
    target_amount: number | string;
    deadline_month: string | null;
    saved: number | string;
};

export async function GoalsContent() {
    await connection();

    const supabase = await createClient();
    const { year, month } = currentYearMonth();

    const [goalsRes, balancesRes] = await Promise.all([
        supabase
            .from("goal_progress")
            .select("goal_id, name, target_amount, deadline_month, saved")
            .order("created_at"),
        supabase.from("account_balances").select("balance").eq("is_archived", false),
    ]);

    if (goalsRes.error || balancesRes.error) {
        console.error("metas:", goalsRes.error ?? balancesRes.error);
        return (
            <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
                Não foi possível carregar as metas. Verifique se a migration foi aplicada.
            </p>
        );
    }

    const goals = (goalsRes.data ?? []) as GoalRow[];
    const totalBalance = sumMoney((balancesRes.data ?? []).map((b: { balance: number | string }) => Number(b.balance)));
    const totalSaved = sumMoney(goals.map((g) => Number(g.saved)));
    const free = sumMoney([totalBalance, -totalSaved]);

    const cards = goals.map((g) => {
        const targetCents = Math.round(Number(g.target_amount) * 100);
        const savedCents = Math.round(Number(g.saved) * 100);
        const remainingCents = Math.max(targetCents - savedCents, 0);

        let deadlineLabel: string | null = null;
        let hint: string | null = null;
        let overdue = false;

        if (g.deadline_month) {
            const [dy, dm] = g.deadline_month.split("-").map(Number);
            deadlineLabel = `${shortMonthLabel(dy, dm)}/${dy}`;
            // Meses que ainda restam, contando o atual.
            const monthsLeft = dy * 12 + dm - (year * 12 + month) + 1;
            if (remainingCents > 0) {
                if (monthsLeft <= 0) overdue = true;
                else hint = `Guardando ${formatBRL(Math.ceil(remainingCents / monthsLeft) / 100)} por mês você chega lá.`;
            }
        }

        return (
            <GoalCard
                key={g.goal_id}
                id={g.goal_id}
                name={g.name}
                target={Number(g.target_amount)}
                saved={Number(g.saved)}
                deadlineLabel={deadlineLabel}
                hint={hint}
                overdue={overdue}
            />
        );
    });

    return (
        <div className="space-y-5">
            <section className="relative overflow-hidden rounded-3xl bg-linear-to-br from-brand-600 via-brand-600 to-emerald-700 p-5 text-white shadow-lg shadow-brand-900/10 dark:from-brand-700 dark:via-brand-800 dark:to-gray-900">
                <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
                <div aria-hidden className="pointer-events-none absolute -bottom-16 right-12 h-40 w-40 rounded-full bg-white/5" />

                <p className="relative text-sm font-medium text-brand-100">Reservado em metas</p>
                <p className="relative mt-1 text-3xl font-bold tracking-tight tabular-nums">{formatBRL(totalSaved)}</p>

                <div className="relative mt-4 flex flex-wrap gap-2 text-xs font-medium">
                    <span className="rounded-full bg-black/15 px-3 py-1.5">Saldo total {formatBRL(totalBalance)}</span>
                    <span className={`rounded-full px-3 py-1.5 ${free < 0 ? "bg-red-500" : "bg-black/15"}`}>
                        Livre {formatBRL(free)}
                    </span>
                </div>
            </section>

            <p className="px-1 text-xs text-gray-500">
                Reservar não tira dinheiro das contas: serve para você não gastar o que já tem destino.
            </p>

            <Collapsible icon={Plus} title="Nova meta" defaultOpen={goals.length === 0}>
                <GoalForm currentMonth={`${year}-${String(month).padStart(2, "0")}`} />
            </Collapsible>

            {goals.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-gray-300 p-8 text-center dark:border-gray-700">
                    <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-brand-700 dark:bg-brand-950 dark:text-brand-400">
                        <Target className="h-6 w-6" />
                    </span>
                    <p className="mt-3 font-semibold">Nenhuma meta ainda</p>
                    <p className="mt-1 text-sm text-gray-500">Reserva de emergência, viagem, celular novo: crie a primeira acima.</p>
                </div>
            ) : (
                <ul className="grid gap-4 md:grid-cols-2">{cards}</ul>
            )}
        </div>
    );
}