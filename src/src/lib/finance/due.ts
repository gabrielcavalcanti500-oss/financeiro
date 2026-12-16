export type DueTone = "red" | "amber" | "gray";

/** Texto do prazo: "atrasada há 3 dias", "vence amanhã"... */
export function dueText(daysLeft: number, type: "income" | "expense"): { text: string; tone: DueTone } {
    if (daysLeft < 0) {
        const days = -daysLeft;
        return { text: `atrasada há ${days} dia${days === 1 ? "" : "s"}`, tone: "red" };
    }
    const verb = type === "income" ? "previsto" : "vence";
    if (daysLeft === 0) return { text: `${verb} hoje`, tone: "red" };
    if (daysLeft === 1) return { text: `${verb} amanhã`, tone: "amber" };
    if (daysLeft <= 5) return { text: `${verb} em ${daysLeft} dias`, tone: "amber" };
    return { text: `${verb} em ${daysLeft} dias`, tone: "gray" };
}

export const DUE_TONE_CLASS: Record<DueTone, string> = {
    red: "text-red-600",
    amber: "text-amber-600",
    gray: "text-gray-500",
};