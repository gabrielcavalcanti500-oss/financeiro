export type Bank = { key: string; color: string; fg: string; initials: string };

type Entry = Bank & { match: string[] };

// Cores aproximadas das marcas. "key" é também o nome do arquivo de logo (public/banks/<key>.png ou .svg).
const BANKS: Entry[] = [
    { key: "nubank", match: ["nubank", "nu"], color: "#820AD1", fg: "#FFFFFF", initials: "Nu" },
    { key: "itau", match: ["itau", "itaucard", "itau unibanco"], color: "#EC7000", fg: "#FFFFFF", initials: "It" },
    { key: "santander", match: ["santander"], color: "#EC0000", fg: "#FFFFFF", initials: "Sa" },
    { key: "bradesco", match: ["bradesco"], color: "#CC092F", fg: "#FFFFFF", initials: "Br" },
    { key: "bb", match: ["banco do brasil", "bb"], color: "#FFEF38", fg: "#0A3E96", initials: "BB" },
    { key: "caixa", match: ["caixa economica", "caixa", "cef"], color: "#0070AF", fg: "#FFFFFF", initials: "Cx" },
    { key: "inter", match: ["inter", "banco inter"], color: "#FF7A00", fg: "#FFFFFF", initials: "In" },
    { key: "c6", match: ["c6", "c6 bank"], color: "#242424", fg: "#FFFFFF", initials: "C6" },
    { key: "picpay", match: ["picpay"], color: "#21C25E", fg: "#FFFFFF", initials: "Pp" },
    { key: "mercadopago", match: ["mercado pago", "mercadopago"], color: "#009EE3", fg: "#FFFFFF", initials: "MP" },
    { key: "xp", match: ["xp", "xp investimentos"], color: "#111111", fg: "#FFD400", initials: "XP" },
    { key: "btg", match: ["btg", "btg pactual"], color: "#001E3C", fg: "#FFFFFF", initials: "BTG" },
    { key: "sicredi", match: ["sicredi"], color: "#3FA110", fg: "#FFFFFF", initials: "Si" },
    { key: "sicoob", match: ["sicoob"], color: "#00363D", fg: "#A4CE4E", initials: "Sc" },
    { key: "safra", match: ["safra"], color: "#0B2A4A", fg: "#FFFFFF", initials: "Sf" },
    { key: "neon", match: ["neon"], color: "#00D4D4", fg: "#062B3A", initials: "Ne" },
    { key: "original", match: ["original", "banco original"], color: "#00A859", fg: "#FFFFFF", initials: "Or" },
    { key: "will", match: ["will", "will bank", "willbank"], color: "#FFE700", fg: "#1A1A1A", initials: "W" },
    { key: "pagbank", match: ["pagbank", "pagseguro"], color: "#13B34B", fg: "#FFFFFF", initials: "Pg" },
    { key: "next", match: ["next"], color: "#00FF5F", fg: "#111111", initials: "Nx" },
];

function normalize(s: string) {
    return s
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
}

function escapeRegExp(s: string) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Reconhece o banco pelo nome da conta/cartão (palavra inteira, para "inter" não casar com "internacional").
 * Conta do tipo "cash" nunca é banco: um "Caixa" em dinheiro não vira Caixa Econômica.
 */
export function bankStyle(name: string, type?: string): Bank | null {
    if (type === "cash") return null;
    const n = normalize(name);
    for (const b of BANKS) {
        for (const m of b.match) {
            if (new RegExp(`(^|[^a-z0-9])${escapeRegExp(m)}([^a-z0-9]|$)`).test(n)) {
                return { key: b.key, color: b.color, fg: b.fg, initials: b.initials };
            }
        }
    }
    return null;
}

/** Escurece uma cor hexadecimal (0 a 1), para fazer o degradê do cartão. */
export function darken(hex: string, amount = 0.35): string {
    const n = parseInt(hex.slice(1), 16);
    const channel = (shift: number) =>
        Math.round(((n >> shift) & 255) * (1 - amount))
            .toString(16)
            .padStart(2, "0");
    return `#${channel(16)}${channel(8)}${channel(0)}`;
}