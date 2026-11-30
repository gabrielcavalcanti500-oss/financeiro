import { connection } from "next/server";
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
        <div className="space-y-6">
            <div className="grid grid-cols-3 divide-x divide-gray-100 rounded-2xl border border-gray-200/80 bg-white py-3 text-center shadow-sm dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-900">
                <div className="min-w-0 px-2">
                    <p className="text-xs text-gray-500">Saldo total</p>
                    <p className="mt-0.5 truncate text-sm font-bold tabular-nums sm:text-base">{formatBRL(totalBalance)}</p>
                </div>
                <div className="min-w-0 px-2">
                    <p className="text-xs text-gray-500">Reservado em metas</p>
                    <p className="mt-0.5 truncate text-sm font-bold tabular-nums text-green-600 dark:text-green-400 sm:text-base">
                        {formatBRL(totalSaved)}
                    </p>
                </div>
                <div className="min-w-0 px-2">
                    <p className="text-xs text-gray-500">Livre</p>
                    <p className={`mt-0.5 truncate text-sm font-bold tabular-nums sm:text-base ${free < 0 ? "text-red-600" : ""}`}>
                        {formatBRL(free)}
                    </p>
                </div>
            </div>

            <p className="-mt-3 px-1 text-xs text-gray-500">
                Reservar não tira dinheiro das contas: serve para você não gastar o que já tem destino.
            </p>

            <GoalForm currentMonth={`${year}-${String(month).padStart(2, "0")}`} />

            {goals.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-gray-300 p-6 text-center text-sm text-gray-500 dark:border-gray-700">
                    Nenhuma meta ainda. Crie a primeira acima.
                </p>
            ) : (
                <ul className="grid gap-4 md:grid-cols-2">{cards}</ul>
            )}
        </div>
    );
}