// Cor do cartão: sempre a mesma para o mesmo nome (na lista e na tela do cartão).
export const CARD_GRADIENTS = [
    "from-brand-400 via-brand-500 to-brand-700",
    "from-indigo-500 to-violet-700",
    "from-rose-500 to-orange-500",
    "from-slate-700 to-slate-950",
    "from-sky-500 to-blue-800",
];

export function cardGradient(name: string): string {
    let hash = 0;
    for (const ch of name) hash += ch.charCodeAt(0);
    return CARD_GRADIENTS[hash % CARD_GRADIENTS.length];
}
