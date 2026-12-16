// Cor do cartão: sempre a mesma para o mesmo nome (na lista e na tela do cartão).
export const CARD_GRADIENTS = [
    "from-indigo-600 to-violet-700",
    "from-emerald-600 to-teal-700",
    "from-rose-500 to-orange-600",
    "from-slate-700 to-gray-900",
    "from-sky-600 to-blue-800",
];

export function cardGradient(name: string): string {
    let hash = 0;
    for (const ch of name) hash += ch.charCodeAt(0);
    return CARD_GRADIENTS[hash % CARD_GRADIENTS.length];
}