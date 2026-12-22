// =========================================================
// Importação de extratos (OFX / CSV)
// Funções puras, sem dependências externas: rodam no cliente e em testes.
// Valores monetários são sempre tratados em centavos (inteiros).
// =========================================================

export type StatementType = "income" | "expense";
export type StatementFormat = "ofx" | "csv";
export type ImportMode = "account" | "card";

export type InstallmentInfo = {
    number: number;
    count: number;
};

export type ParsedStatementRow = {
    id: string;
    date: string; // YYYY-MM-DD
    description: string; // até 100 caracteres
    cents: number; // com sinal: positivo = receita, negativo = despesa
    type: StatementType;
    fitid?: string;
    categoryName?: string; // dica de categoria vinda do CSV
    installmentNumber?: number;
    installmentsCount?: number;
};

export type StatementParseResult =
    | {
          ok: true;
          format: StatementFormat;
          rows: ParsedStatementRow[];
          ignored: number;
          warnings: string[];
      }
    | { ok: false; error: string };

export const MAX_IMPORT_ROWS = 500;
export const MAX_IMPORT_FILE_BYTES = 5 * 1024 * 1024;

const MAX_DESCRIPTION = 100;

function pad2(n: number): string {
    return String(n).padStart(2, "0");
}

function validISO(y: number, m: number, d: number): string | null {
    if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return null;
    if (y < 1990 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
    const date = new Date(Date.UTC(y, m - 1, d));
    if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
        return null;
    }
    return `${y}-${pad2(m)}-${pad2(d)}`;
}

/** Aceita dd/mm/aaaa, dd/mm/aa, aaaa-mm-dd, dd-mm-aaaa, dd.mm.aaaa, dd/mm e aaaammdd. */
export function parseDateToISO(raw: string, fallbackYear = new Date().getFullYear()): string | null {
    let s = raw.trim().replace(/^["']|["']$/g, "");
    if (!s) return null;
    // remove hora ("15/11/2026 14:32" ou "2026-11-15T14:32:00")
    s = s.replace(/[T\s]\d{1,2}:\d{2}(:\d{2})?([.-]\d+)?(Z|[+-]\d{2}:?\d{2})?$/i, "").trim();

    let match: RegExpExecArray | null;
    let y: number;
    let m: number;
    let d: number;

    if ((match = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s))) {
        y = Number(match[1]);
        m = Number(match[2]);
        d = Number(match[3]);
    } else if ((match = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/.exec(s))) {
        d = Number(match[1]);
        m = Number(match[2]);
        y = Number(match[3]);
        if (y < 100) y += y < 70 ? 2000 : 1900;
    } else if ((match = /^(\d{1,2})[-/.](\d{1,2})$/.exec(s))) {
        d = Number(match[1]);
        m = Number(match[2]);
        y = fallbackYear;
    } else if (/^\d{8}$/.test(s)) {
        y = Number(s.slice(0, 4));
        m = Number(s.slice(4, 6));
        d = Number(s.slice(6, 8));
    } else {
        return null;
    }

    return validISO(y, m, d);
}

/**
 * Converte texto monetário em centavos com sinal.
 * Suporta "1.234,56", "1,234.56", "-45,90", "(45,90)", "45,90 D", "R$ 10,5".
 */
export function parseAmountToCents(raw: string): number | null {
    let s = raw
        .trim()
        .replace(/\u00a0/g, " ")
        .replace(/R\$\s*/gi, "")
        .replace(/\s+/g, "");
    if (!s) return null;

    let negative = false;
    if (/^\(.*\)$/.test(s)) {
        negative = true;
        s = s.slice(1, -1);
    }
    if (s.startsWith("-")) {
        negative = true;
        s = s.slice(1);
    } else if (s.startsWith("+")) {
        s = s.slice(1);
    }
    // alguns bancos usam sufixo D/C (débito/crédito)
    if (/[dD]$/.test(s)) {
        negative = true;
        s = s.slice(0, -1);
    } else if (/[cC]$/.test(s)) {
        s = s.slice(0, -1);
    }

    if (!s || !/^[\d.,]+$/.test(s)) return null;

    const lastComma = s.lastIndexOf(",");
    const lastDot = s.lastIndexOf(".");
    const lastSep = Math.max(lastComma, lastDot);

    let integerPart = s;
    let fraction = "00";

    if (lastSep >= 0) {
        const sep = s[lastSep];
        const after = s.slice(lastSep + 1);
        const sepCount = s.split(sep).length - 1;
        const otherSep = sep === "," ? "." : ",";
        const hasOther = s.includes(otherSep);

        if (after.length === 2 || (after.length === 1 && sepCount === 1)) {
            const before = s.slice(0, lastSep);
            // Com um separador só de cada tipo, o último é o decimal.
            // Se o separador se repetir antes (ex.: "1.234.567,89"), os anteriores são milhar.
            integerPart = before.split(/[.,]/).join("");
            fraction = after.padEnd(2, "0");
        } else if (after.length === 3 && !hasOther) {
            // "1.234" (milhar) ou "1,234" -> inteiro
            integerPart = s.split(/[.,]/).join("");
            fraction = "00";
        } else if (after.length === 3) {
            integerPart = s.split(/[.,]/).join("");
            fraction = "00";
        } else {
            return null;
        }
    }

    if (!/^\d+$/.test(integerPart) || !/^\d{2}$/.test(fraction)) return null;
    if (integerPart.length > 15) return null;

    const cents = Number(integerPart) * 100 + Number(fraction);
    if (!Number.isSafeInteger(cents)) return null;
    return negative ? -cents : cents;
}

/** Centavos -> string decimal positiva segura para o banco ("1234.56"). */
export function centsToDecimalString(cents: number): string {
    const abs = Math.abs(Math.round(cents));
    return `${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}

/** Valor numérico vindo do banco (numeric) -> centavos inteiros. */
export function moneyToCents(value: number | string): number {
    const n = typeof value === "number" ? value : Number(value);
    return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

/** Texto minúsculo, sem acentos e só com letras/números separados por espaço. */
export function normalizeStatementText(input: string): string {
    return input
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
}

const STOPWORDS = new Set([
    "de", "da", "do", "das", "dos", "e", "ou", "em", "no", "na", "nos", "nas", "para", "com", "sem", "por",
    "ao", "aos", "um", "uma", "uns", "umas", "the", "and", "of",
    "pix", "ted", "doc", "tef", "compra", "compras", "pagamento", "pagamentos", "debito", "credito",
    "transferencia", "enviado", "enviada", "recebido", "recebida", "via", "online", "app", "conta", "cartao",
    "ltda", "eireli", "mei", "me", "sa", "cia", "r", "rs", "brl",
]);

/** Tokens úteis da descrição (sem ruído bancário e sem números). */
export function statementTokens(input: string): string[] {
    return normalizeStatementText(input)
        .split(" ")
        .filter((t) => t.length >= 3 && !STOPWORDS.has(t) && !/^\d+$/.test(t));
}

function stripControl(input: string): string {
    let out = "";
    for (const ch of input) {
        const code = ch.charCodeAt(0);
        if (code >= 32 && code !== 127) out += ch;
    }
    return out;
}

function cleanText(input: string | undefined): string {
    if (!input) return "";
    return stripControl(input).replace(/\s+/g, " ").trim();
}

const CARD_CREDIT_WORDS = [
    "pagamento",
    "pgto",
    "pagto",
    "payment",
    "estorno",
    "credito",
    "devolucao",
    "reembolso",
    "cashback",
    "restituicao",
    "chargeback",
];

/** Linhas de pagamento/estorno da fatura não são compras e ficam de fora. */
function isCardCreditDescription(description: string): boolean {
    const n = normalizeStatementText(description);
    if (!n) return false;
    return CARD_CREDIT_WORDS.some((word) => n === word || n.startsWith(`${word} `));
}

function validInstallment(number: number, count: number): boolean {
    return (
        Number.isInteger(number) &&
        Number.isInteger(count) &&
        number >= 1 &&
        count >= 2 &&
        count <= 48 &&
        number <= count
    );
}

/**
 * Separa a marca de parcela da descrição da fatura.
 * Ex.: "LOJA X 03/10", "LOJA (3/10)", "NETFLIX PARCELA 3 DE 12".
 */
export function splitInstallment(input: string): {
    description: string;
    installment: InstallmentInfo | null;
} {
    const original = cleanText(input);
    if (!original) return { description: "", installment: null };

    const explicit = /\bparc(?:ela)?\.?\s*(\d{1,2})\s*(?:\/|de|x)\s*(\d{1,2})\b/i.exec(original);
    if (explicit) {
        const number = Number(explicit[1]);
        const count = Number(explicit[2]);
        if (validInstallment(number, count)) {
            const cleaned = cleanText(
                `${original.slice(0, explicit.index)} ${original.slice(explicit.index + explicit[0].length)}`
            )
                .replace(/^[\s\-–—,;:]+/, "")
                .replace(/[\s\-–—,;:]+$/, "");
            return { description: cleaned || original, installment: { number, count } };
        }
    }

    const trailing = /(?:^|[\s\-–—(])(\d{1,2})\s*(?:\/|de)\s*(\d{1,2})\s*[)\]\-–—.,;:]*$/i.exec(original);
    if (trailing) {
        const number = Number(trailing[1]);
        const count = Number(trailing[2]);
        if (validInstallment(number, count)) {
            const cleaned = cleanText(original.slice(0, trailing.index)).replace(/[\s\-–—,;:]+$/, "");
            return { description: cleaned || original, installment: { number, count } };
        }
    }

    return { description: original, installment: null };
}

export function detectInstallment(input: string): InstallmentInfo | null {
    return splitInstallment(input).installment;
}

function cleanDescription(input: string): string {
    return cleanText(input).slice(0, MAX_DESCRIPTION);
}

function decodeEntities(input: string): string {
    return input
        .replace(/&amp;/gi, "&")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">")
        .replace(/&quot;/gi, '"')
        .replace(/&#39;|&apos;/gi, "'")
        .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)));
}

/** Decodifica bytes do arquivo tentando UTF-8 e caindo para Windows-1252 (comum em OFX de banco). */
export function decodeStatementBuffer(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
        return new TextDecoder("utf-16le").decode(buffer).replace(/^\uFEFF/, "");
    }
    if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
        return new TextDecoder("utf-16be").decode(buffer).replace(/^\uFEFF/, "");
    }
    if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
        return new TextDecoder("utf-8").decode(buffer).replace(/^\uFEFF/, "");
    }
    try {
        return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
    } catch {
        try {
            return new TextDecoder("windows-1252").decode(buffer);
        } catch {
            return new TextDecoder().decode(buffer);
        }
    }
}

// =========================================================
// OFX
// =========================================================

function ofxTag(block: string, tag: string): string | undefined {
    const re = new RegExp(`<${tag}>\\s*([^<\\r\\n]*)`, "i");
    const match = re.exec(block);
    if (!match) return undefined;
    return decodeEntities(match[1].trim());
}

function ofxDate(raw: string | undefined, fallbackYear: number): string | null {
    if (!raw) return null;
    const digits = raw.trim();
    if (/^\d{8}/.test(digits)) {
        return validISO(Number(digits.slice(0, 4)), Number(digits.slice(4, 6)), Number(digits.slice(6, 8)));
    }
    return parseDateToISO(digits, fallbackYear);
}

function parseOfx(text: string, fallbackYear: number, mode: ImportMode): StatementParseResult {
    if (/<INVSTMTRS>/i.test(text)) {
        return { ok: false, error: "Extratos de investimentos ainda não são suportados. Use OFX/CSV de conta corrente ou fatura de cartão." };
    }
    if (mode === "account" && /<CCSTMTRS>|<CCACCTFROM>/i.test(text) && !/<STMTRS>/i.test(text)) {
        return {
            ok: false,
            error:
                "Este arquivo parece ser a fatura de um cartão de crédito. Escolha “Cartão de crédito” acima para importá-la.",
        };
    }

    const blocks: string[] = [];
    const blockRe = /<STMTTRN>([\s\S]*?)<\/STMTTRN>/gi;
    let match: RegExpExecArray | null;
    while ((match = blockRe.exec(text)) !== null) {
        blocks.push(match[1]);
    }

    if (blocks.length === 0) {
        return {
            ok: false,
            error: "Nenhum lançamento encontrado no OFX. Confira se o arquivo tem transações no período.",
        };
    }

    const rows: ParsedStatementRow[] = [];
    const cardCandidates: {
        date: string;
        description: string;
        amount: number;
        fitid?: string;
    }[] = [];
    let ignored = 0;
    let skippedCredits = 0;

    for (const block of blocks) {
        const date = ofxDate(ofxTag(block, "DTPOSTED") ?? ofxTag(block, "DTUSER"), fallbackYear);
        const amount = parseAmountToCents(ofxTag(block, "TRNAMT") ?? "");
        if (!date || amount === null || amount === 0) {
            ignored += 1;
            continue;
        }

        const name = cleanText(ofxTag(block, "NAME"));
        const memo = cleanText(ofxTag(block, "MEMO"));
        let description = name || memo;
        if (name && memo && normalizeStatementText(name) !== normalizeStatementText(memo)) {
            const normName = normalizeStatementText(name);
            const generic = ["compra", "pagamento", "pix", "transferencia", "debito", "credito", "ted", "doc"];
            if (normName.length <= 5 || generic.includes(normName)) {
                description = `${name} - ${memo}`;
            }
        }
        const fitid = cleanText(ofxTag(block, "FITID")) || undefined;

        if (mode === "card") {
            if (isCardCreditDescription(description)) {
                skippedCredits += 1;
                continue;
            }
            cardCandidates.push({ date, description, amount, fitid });
            continue;
        }

        rows.push({
            id: `row-${rows.length}`,
            date,
            description: cleanDescription(description || "Lançamento bancário"),
            cents: amount,
            type: amount > 0 ? "income" : "expense",
            fitid,
        });
    }

    if (mode === "card") {
        if (cardCandidates.length === 0) {
            return {
                ok: false,
                error: "Nenhuma compra encontrada na fatura. Pagamentos e créditos não são importados.",
            };
        }

        // O sinal das compras varia entre bancos; o sinal majoritário indica o padrão do arquivo.
        const positive = cardCandidates.filter((row) => row.amount > 0).length;
        const negative = cardCandidates.length - positive;
        const purchaseSign = negative > positive ? -1 : positive > negative ? 1 : negative > 0 ? -1 : 1;

        for (const candidate of cardCandidates) {
            if (Math.sign(candidate.amount) !== purchaseSign) {
                skippedCredits += 1;
                continue;
            }
            const split = splitInstallment(candidate.description || "Compra no cartão");
            rows.push({
                id: `row-${rows.length}`,
                date: candidate.date,
                description: cleanDescription(split.description || "Compra no cartão"),
                cents: -Math.abs(candidate.amount),
                type: "expense",
                fitid: candidate.fitid,
                installmentNumber: split.installment?.number,
                installmentsCount: split.installment?.count,
            });
        }
    }

    if (rows.length === 0) {
        return {
            ok: false,
            error:
                mode === "card"
                    ? "Nenhuma compra encontrada na fatura. Pagamentos e créditos não são importados."
                    : "Nenhum lançamento válido encontrado no OFX (data e valor não reconhecidos).",
        };
    }
    if (rows.length > MAX_IMPORT_ROWS) {
        return {
            ok: false,
            error: `O arquivo tem ${rows.length} lançamentos; o limite é ${MAX_IMPORT_ROWS} por importação. Exporte um período menor.`,
        };
    }

    const warnings: string[] = [];
    if (ignored > 0) warnings.push(`${ignored} lançamento(s) sem data ou valor reconhecidos foram ignorados.`);
    if (skippedCredits > 0) {
        warnings.push(`${skippedCredits} pagamento(s) ou crédito(s) da fatura foram ignorados.`);
    }

    return { ok: true, format: "ofx", rows, ignored: ignored + skippedCredits, warnings };
}

// =========================================================
// CSV
// =========================================================

function parseDelimited(text: string, delimiter: string): string[][] {
    const records: string[][] = [];
    let row: string[] = [];
    let cell = "";
    let inQuotes = false;

    for (let i = 0; i < text.length; i += 1) {
        const ch = text[i];
        if (inQuotes) {
            if (ch === '"') {
                if (text[i + 1] === '"') {
                    cell += '"';
                    i += 1;
                } else {
                    inQuotes = false;
                }
            } else {
                cell += ch;
            }
        } else if (ch === '"' && cell === "") {
            inQuotes = true;
        } else if (ch === delimiter) {
            row.push(cell);
            cell = "";
        } else if (ch === "\r" || ch === "\n") {
            if (ch === "\r" && text[i + 1] === "\n") i += 1;
            row.push(cell);
            cell = "";
            records.push(row);
            row = [];
        } else {
            cell += ch;
        }
    }
    if (cell !== "" || row.length > 0) {
        row.push(cell);
        records.push(row);
    }
    return records;
}

function detectDelimiter(text: string): string {
    const sample = text.split(/\r?\n/).slice(0, 30).join("\n");
    const candidates = [";", ",", "\t", "|"];
    let best = ";";
    let bestScore = 0;

    for (const delimiter of candidates) {
        const records = parseDelimited(sample, delimiter).filter((r) => r.some((c) => c.trim() !== ""));
        if (records.length === 0) continue;
        const counts = new Map<number, number>();
        for (const record of records) {
            counts.set(record.length, (counts.get(record.length) ?? 0) + 1);
        }
        const [cols, freq] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
        if (cols < 2) continue;
        const score = (freq / records.length) * 100 + Math.min(cols, 10);
        if (score > bestScore) {
            bestScore = score;
            best = delimiter;
        }
    }
    return best;
}

const DATE_HEADERS = [
    "data lancamento", "data do lancamento", "data da compra", "data compra", "data transacao",
    "transaction date", "date", "data", "dt", "posted",
];
const AMOUNT_HEADERS = [
    "valor (r$)", "valor r$", "valor em r$", "valor do lancamento", "valor lancamento", "valor transacao",
    "valor da compra", "valor da fatura", "valor", "amount", "value", "quantia", "montante", "total",
];
const DESC_HEADERS = [
    "descricao do lancamento", "descricao da compra", "descricao transacao", "descricao",
    "description", "estabelecimento", "titulo", "title", "historico", "lancamento", "memo", "nome",
    "favorecido", "detalhes", "detail",
];
const CATEGORY_HEADERS = ["categoria", "category", "classificacao", "classification"];
const TYPE_HEADERS = ["tipo", "type", "natureza", "d/c", "dc", "debito/credito"];
const ID_HEADERS = ["identificador", "fitid", "id", "numero documento", "numero do documento", "documento", "referencia", "ref"];
const INSTALLMENT_HEADERS = ["parcela", "parcelas", "installment", "installments", "numero da parcela", "numero parcela"];

function findColumn(cells: string[], names: string[]): number {
    for (const name of names) {
        const exact = cells.findIndex((c) => c === name);
        if (exact >= 0) return exact;
    }
    for (const name of names) {
        const idx = cells.findIndex((c) => c.includes(name));
        if (idx >= 0) return idx;
    }
    return -1;
}

function findAltDescriptionColumn(cells: string[], used: number): number {
    const names = ["historico", "lancamento", "detalhes", "estabelecimento", "memo"];
    for (const name of names) {
        const idx = cells.findIndex((c, i) => i !== used && c === name);
        if (idx >= 0) return idx;
    }
    return -1;
}

type CsvHeader = {
    dateIdx: number;
    descIdx: number;
    altDescIdx: number;
    amountIdx: number;
    categoryIdx: number;
    typeIdx: number;
    idIdx: number;
    installmentIdx: number;
};

function detectCsvHeader(cells: string[]): CsvHeader | null {
    const dateIdx = findColumn(cells, DATE_HEADERS);
    const amountIdx = findColumn(cells, AMOUNT_HEADERS);
    if (dateIdx < 0 || amountIdx < 0 || dateIdx === amountIdx) return null;
    const descIdx = findColumn(cells, DESC_HEADERS);
    return {
        dateIdx,
        descIdx,
        altDescIdx: descIdx >= 0 ? findAltDescriptionColumn(cells, descIdx) : -1,
        amountIdx,
        categoryIdx: findColumn(cells, CATEGORY_HEADERS),
        typeIdx: findColumn(cells, TYPE_HEADERS),
        idIdx: findColumn(cells, ID_HEADERS),
        installmentIdx: findColumn(cells, INSTALLMENT_HEADERS),
    };
}

function typeSign(raw: string | undefined): -1 | 0 | 1 {
    if (!raw) return 0;
    const n = normalizeStatementText(raw);
    if (["d", "debito", "debit", "saida"].includes(n)) return -1;
    if (["c", "credito", "credit", "entrada"].includes(n)) return 1;
    return 0;
}

function isBalanceDescription(description: string): boolean {
    const n = normalizeStatementText(description);
    return n === "saldo" || n.startsWith("saldo anterior") || n.startsWith("saldo atual") ||
        n.startsWith("saldo final") || n.startsWith("saldo do dia") || n.startsWith("saldo em conta") ||
        n.startsWith("saldo disponivel") || n.startsWith("saldo bloqueado");
}

type RawCsvRow = {
    date: string;
    description: string;
    cents: number;
    fitid?: string;
    categoryName?: string;
    installment?: InstallmentInfo | null;
};

function parseCsv(text: string, fallbackYear: number, mode: ImportMode): StatementParseResult {
    const delimiter = detectDelimiter(text);
    const rawRecords = parseDelimited(text, delimiter)
        .map((cells) => cells.map((c) => cleanText(c)))
        .filter((cells) => cells.some((c) => c !== ""));

    if (rawRecords.length === 0) {
        return { ok: false, error: "O arquivo está vazio." };
    }

    // Procura um cabeçalho nas primeiras linhas (alguns bancos colocam texto antes da tabela).
    let header: CsvHeader | null = null;
    let headerIndex = -1;
    const scanLimit = Math.min(rawRecords.length, 20);
    for (let i = 0; i < scanLimit; i += 1) {
        const normalized = rawRecords[i].map((c) => normalizeStatementText(c));
        const found = detectCsvHeader(normalized);
        if (found) {
            header = found;
            headerIndex = i;
            break;
        }
    }

    const rawRows: RawCsvRow[] = [];
    let ignored = 0;

    function pushRow(
        date: string | null,
        description: string,
        cents: number | null,
        fitid?: string,
        categoryName?: string,
        installment?: InstallmentInfo | null
    ) {
        if (!date || cents === null || cents === 0 || isBalanceDescription(description)) {
            ignored += 1;
            return;
        }
        rawRows.push({
            date,
            description,
            cents,
            fitid,
            categoryName: categoryName ? cleanText(categoryName).slice(0, 60) || undefined : undefined,
            installment,
        });
    }

    if (header) {
        for (let i = headerIndex + 1; i < rawRecords.length; i += 1) {
            const cells = rawRecords[i];
            if (cells.every((c) => c === "")) continue;
            // linha repetida de cabeçalho (alguns sistemas repetem a cada página)
            if (normalizeStatementText(cells[header.dateIdx] ?? "") === "data" && normalizeStatementText(cells[header.amountIdx] ?? "") === "valor") {
                continue;
            }

            const date = parseDateToISO(cells[header.dateIdx] ?? "", fallbackYear);
            let cents = parseAmountToCents(cells[header.amountIdx] ?? "");
            const sign = typeSign(header.typeIdx >= 0 ? cells[header.typeIdx] : undefined);
            if (cents !== null && sign < 0 && cents > 0) cents = -cents;
            if (cents !== null && sign > 0 && cents < 0) cents = -cents;

            const primary = header.descIdx >= 0 ? (cells[header.descIdx] ?? "") : "";
            const alt = header.altDescIdx >= 0 ? (cells[header.altDescIdx] ?? "") : "";
            const description = primary || alt;
            const fitid = header.idIdx >= 0 ? (cells[header.idIdx] ?? "") : "";
            const categoryName = header.categoryIdx >= 0 ? (cells[header.categoryIdx] ?? "") : "";
            const installmentRaw = header.installmentIdx >= 0 ? (cells[header.installmentIdx] ?? "") : "";
            const installment = installmentRaw ? splitInstallment(installmentRaw).installment : null;

            pushRow(date, description, cents, fitid || undefined, categoryName || undefined, installment);
        }
    } else {
        // Sem cabeçalho: tenta inferir as colunas em cada linha.
        for (const cells of rawRecords) {
            let dateIdx = -1;
            let date: string | null = null;
            for (let i = 0; i < cells.length; i += 1) {
                const parsed = parseDateToISO(cells[i], fallbackYear);
                if (parsed) {
                    dateIdx = i;
                    date = parsed;
                    break;
                }
            }
            if (dateIdx < 0) {
                ignored += 1;
                continue;
            }

            let amountIdx = -1;
            let cents: number | null = null;
            for (let i = 0; i < cells.length; i += 1) {
                if (i === dateIdx) continue;
                const raw = cells[i];
                if (!raw || !/\d/.test(raw)) continue;
                const looksMoney = /[.,]|[R$]|^-|^\+|^\(/.test(raw);
                if (!looksMoney) continue;
                const parsed = parseAmountToCents(raw);
                if (parsed !== null) {
                    amountIdx = i;
                    cents = parsed;
                    break;
                }
            }
            if (amountIdx < 0 || cents === null) {
                ignored += 1;
                continue;
            }

            let description = "";
            for (let i = 0; i < cells.length; i += 1) {
                if (i === dateIdx || i === amountIdx) continue;
                if (cells[i].length > description.length && !/^[\d\s.,-]+$/.test(cells[i])) {
                    description = cells[i];
                }
            }
            pushRow(date, description, cents);
        }
    }

    if (rawRows.length === 0) {
        return {
            ok: false,
            error:
                "Nenhum lançamento encontrado no CSV. Confira se o arquivo tem as colunas de data, descrição e valor (exporte novamente em CSV ou OFX).",
        };
    }

    let rows: ParsedStatementRow[] = [];
    let skippedCredits = 0;

    if (mode === "card") {
        // Na fatura, pagamentos e estornos não são compras. Entre as compras, o sinal
        // majoritário indica como o banco exportou (positivo ou negativo).
        const purchases: RawCsvRow[] = [];
        for (const raw of rawRows) {
            if (isCardCreditDescription(raw.description)) {
                skippedCredits += 1;
                continue;
            }
            purchases.push(raw);
        }
        if (purchases.length === 0) {
            return {
                ok: false,
                error: "Nenhuma compra encontrada na fatura. Pagamentos e créditos não são importados.",
            };
        }

        const positive = purchases.filter((row) => row.cents > 0).length;
        const negative = purchases.length - positive;
        const purchaseSign = negative > positive ? -1 : positive > negative ? 1 : negative > 0 ? -1 : 1;

        for (const raw of purchases) {
            if (Math.sign(raw.cents) !== purchaseSign) {
                skippedCredits += 1;
                continue;
            }
            const split = splitInstallment(raw.description);
            const installment = raw.installment ?? split.installment;
            rows.push({
                id: `row-${rows.length}`,
                date: raw.date,
                description: cleanDescription(split.description || "Compra no cartão"),
                cents: -Math.abs(raw.cents),
                type: "expense",
                fitid: raw.fitid,
                categoryName: raw.categoryName,
                installmentNumber: installment?.number,
                installmentsCount: installment?.count,
            });
        }
    } else {
        rows = rawRows.map((raw, index) => ({
            id: `row-${index}`,
            date: raw.date,
            description: cleanDescription(raw.description || "Lançamento bancário"),
            cents: raw.cents,
            type: raw.cents > 0 ? "income" : "expense",
            fitid: raw.fitid,
            categoryName: raw.categoryName,
        }));
    }

    if (rows.length === 0) {
        return {
            ok: false,
            error:
                mode === "card"
                    ? "Nenhuma compra encontrada na fatura. Pagamentos e créditos não são importados."
                    : "Nenhum lançamento encontrado no CSV. Confira se o arquivo tem as colunas de data, descrição e valor (exporte novamente em CSV ou OFX).",
        };
    }
    if (rows.length > MAX_IMPORT_ROWS) {
        return {
            ok: false,
            error: `O arquivo tem ${rows.length} lançamentos; o limite é ${MAX_IMPORT_ROWS} por importação. Exporte um período menor.`,
        };
    }

    const warnings: string[] = [];
    if (!header) {
        warnings.push("Cabeçalho não identificado: tentamos ler cada linha pela ordem data, descrição e valor.");
    }
    if (ignored > 0) warnings.push(`${ignored} linha(s) sem data/valor reconhecidos foram ignoradas.`);
    if (skippedCredits > 0) {
        warnings.push(`${skippedCredits} pagamento(s) ou crédito(s) da fatura foram ignorados.`);
    }

    return { ok: true, format: "csv", rows, ignored: ignored + skippedCredits, warnings };
}

/** Detecta o formato pelo conteúdo e extrai os lançamentos. */
export function parseStatement(
    text: string,
    options?: { fallbackYear?: number; mode?: ImportMode }
): StatementParseResult {
    const content = text.replace(/^\uFEFF/, "").trim();
    if (!content) return { ok: false, error: "O arquivo está vazio." };
    const fallbackYear = options?.fallbackYear ?? new Date().getFullYear();
    const mode = options?.mode ?? "account";
    if (/<OFX|<STMTTRN/i.test(content)) return parseOfx(content, fallbackYear, mode);
    return parseCsv(content, fallbackYear, mode);
}

// =========================================================
// Categorização automática
// =========================================================

export type CategoryOption = {
    id: string;
    name: string;
    type: StatementType;
    color?: string;
};

export type CategoryHistoryEntry = {
    description: string;
    type: StatementType;
    categoryId: string;
};

export type CategorySuggestion = {
    categoryId: string;
    source: "history" | "keyword" | "file";
};

export type CategoryMatcher = (
    description: string,
    type: StatementType,
    hint?: string
) => CategorySuggestion | null;

const EXPENSE_KEYWORDS: { words: string[]; hints: string[] }[] = [
    {
        words: [
            "ifood", "rappi", "aiqfome", "restaurante", "padaria", "panificadora", "lanchonete", "cafeteria",
            "cafe", "mercado", "supermercado", "hipermercado", "hortifruti", "sacolao", "acougue", "peixaria",
            "delivery", "pizzaria", "pizza", "hamburgueria", "burger", "sushi", "comida", "almoco", "jantar",
            "marmita", "doceria", "sorveteria", "acai",
        ],
        hints: ["alimentacao"],
    },
    {
        words: ["aluguel", "condominio", "energia", "enel", "cemig", "copel", "cpfl", "rge", "celg", "luz", "sabesp", "agua", "saneamento", "gas", "internet", "vivo", "claro", "tim", "oi", "fibra", "iptu"],
        hints: ["moradia"],
    },
    {
        words: [
            "uber", "99", "99app", "cabify", "taxi", "gasolina", "etanol", "diesel", "combustivel", "posto",
            "ipiranga", "shell", "petrobras", "estacionamento", "metro", "onibus", "passagem", "bilhete", "pedagio",
        ],
        hints: ["transporte"],
    },
    {
        words: ["farmacia", "drogaria", "drogasil", "hospital", "clinica", "laboratorio", "exame", "medico", "dentista", "odontologia", "academia", "smartfit", "bluefit"],
        hints: ["saude"],
    },
    {
        words: ["curso", "escola", "colegio", "faculdade", "universidade", "udemy", "alura", "livro", "livraria", "mensalidade escolar", "educacao"],
        hints: ["educacao"],
    },
    {
        words: ["cinema", "teatro", "ingresso", "show", "bar", "cerveja", "game", "jogo", "steam", "playstation", "xbox", "nintendo", "parque", "museu", "hotel", "airbnb", "voo", "passagem aerea", "lazer"],
        hints: ["lazer"],
    },
    {
        words: [
            "netflix", "spotify", "disney", "disneyplus", "hbo", "globoplay", "youtube", "deezer", "twitch",
            "chatgpt", "openai", "canva", "adobe", "icloud", "google one", "googleone", "dropbox", "paramount",
            "crunchyroll", "prime video", "primevideo", "amazon prime", "assinatura", "assinaturas",
        ],
        hints: ["assinatura"],
    },
    {
        words: ["mercado livre", "shopee", "magalu", "magazine luiza", "americanas", "shein", "aliexpress", "amazon", "loja", "shopping", "roupa", "calcado", "eletronico", "eletrodomestico", "casas bahia", "ponto frio", "fast shop"],
        hints: ["compras"],
    },
];

const INCOME_KEYWORDS: { words: string[]; hints: string[] }[] = [
    { words: ["salario", "folha", "holerite", "proventos"], hints: ["salario"] },
    { words: ["rendimento", "rendimentos", "dividendo", "dividendos", "juros", "investimento", "investimentos"], hints: ["investimento"] },
    { words: ["venda", "vendas", "recebimento de venda"], hints: ["venda"] },
    { words: ["servico", "servicos", "freela", "freelance"], hints: ["servico"] },
    { words: ["reembolso", "reembolsos", "restituicao"], hints: ["outros recebimentos"] },
];

function buildMatcher(
    history: CategoryHistoryEntry[],
    categories: CategoryOption[]
): CategoryMatcher {
    const categoryById = new Map(categories.map((c) => [c.id, c]));

    // histórico: chave exata (tokens ordenados) -> contagem por categoria
    const exactMap = new Map<string, Map<string, number>>();
    const tokenMap = new Map<string, Map<string, number>>();

    function bump(map: Map<string, Map<string, number>>, key: string, categoryId: string) {
        let counts = map.get(key);
        if (!counts) {
            counts = new Map();
            map.set(key, counts);
        }
        counts.set(categoryId, (counts.get(categoryId) ?? 0) + 1);
    }

    function fullKey(description: string): string {
        const tokens = statementTokens(description);
        if (tokens.length === 0) return normalizeStatementText(description);
        return tokens.slice().sort().join(" ");
    }

    for (const entry of history) {
        if (!entry.categoryId) continue;
        const category = categoryById.get(entry.categoryId);
        if (!category || category.type !== entry.type) continue;

        const key = `${entry.type}|${fullKey(entry.description)}`;
        if (key.endsWith("|")) continue;
        bump(exactMap, key, entry.categoryId);

        const uniqueTokens = new Set(statementTokens(entry.description));
        for (const token of uniqueTokens) {
            bump(tokenMap, `${entry.type}|${token}`, entry.categoryId);
        }
    }

    // palavras-chave pré-definidas (frases mais longas tinham prioridade)
    const keywordRules = [
        ...EXPENSE_KEYWORDS.flatMap((rule) =>
            rule.words.map((word) => ({ keyword: normalizeStatementText(word), hints: rule.hints, type: "expense" as const }))
        ),
        ...INCOME_KEYWORDS.flatMap((rule) =>
            rule.words.map((word) => ({ keyword: normalizeStatementText(word), hints: rule.hints, type: "income" as const }))
        ),
    ]
        .filter((r) => r.keyword.length > 0)
        .sort((a, b) => b.keyword.length - a.keyword.length);

    function choose(counts: Map<string, number> | undefined): string | null {
        if (!counts || counts.size === 0) return null;
        let bestId: string | null = null;
        let best = -1;
        let tie = false;
        for (const [id, count] of counts) {
            if (count > best) {
                best = count;
                bestId = id;
                tie = false;
            } else if (count === best) {
                tie = true;
            }
        }
        return tie ? null : bestId;
    }

    function findByHint(type: StatementType, hints: string[]): string | null {
        const candidates = categories.filter((c) => c.type === type);
        for (const hint of hints) {
            const h = normalizeStatementText(hint);
            const found = candidates.find((c) => {
                const n = normalizeStatementText(c.name);
                return n.length >= 3 && (n.includes(h) || h.includes(n));
            });
            if (found) return found.id;
        }
        return null;
    }

    return (description, type, hint) => {
        if (hint) {
            const normalizedHint = normalizeStatementText(hint);
            if (normalizedHint) {
                const exact = categories.find(
                    (c) => c.type === type && normalizeStatementText(c.name) === normalizedHint
                );
                if (exact) return { categoryId: exact.id, source: "file" };
                const partial = categories.find((c) => {
                    if (c.type !== type) return false;
                    const n = normalizeStatementText(c.name);
                    return n.length >= 4 && (normalizedHint.includes(n) || n.includes(normalizedHint));
                });
                if (partial) return { categoryId: partial.id, source: "file" };
            }
        }

        const key = fullKey(description);
        if (key) {
            const exact = choose(exactMap.get(`${type}|${key}`));
            if (exact) return { categoryId: exact, source: "history" };
        }

        const padded = ` ${normalizeStatementText(description)} `;
        for (const rule of keywordRules) {
            if (rule.type !== type) continue;
            if (padded.includes(` ${rule.keyword} `)) {
                const found = findByHint(type, rule.hints);
                if (found) return { categoryId: found, source: "keyword" };
            }
        }

        const tokens = new Set(statementTokens(description));
        if (tokens.size > 0) {
            const score = new Map<string, number>();
            for (const token of tokens) {
                const counts = tokenMap.get(`${type}|${token}`);
                if (!counts) continue;
                for (const [categoryId, count] of counts) {
                    score.set(categoryId, (score.get(categoryId) ?? 0) + count);
                }
            }
            const winner = choose(score);
            if (winner) return { categoryId: winner, source: "history" };
        }

        return null;
    };
}

export function createCategoryMatcher(
    history: CategoryHistoryEntry[],
    categories: CategoryOption[]
): CategoryMatcher {
    return buildMatcher(history, categories);
}

// =========================================================
// Duplicados
// =========================================================

export type ExistingTx = {
    id: string;
    description: string;
    date: string;
    type: StatementType;
    cents: number; // com sinal
    accountId: string;
};

export function historyDedupeKey(
    accountId: string,
    date: string,
    cents: number,
    type: StatementType
): string {
    return `${accountId}|${date}|${Math.abs(Math.round(cents))}|${type}`;
}

export type DescriptionMatch = "exact" | "similar" | null;

export function matchDescription(a: string, b: string): DescriptionMatch {
    const na = normalizeStatementText(a);
    const nb = normalizeStatementText(b);
    if (!na || !nb) return null;
    if (na === nb) return "exact";
    if (na.length >= 4 && nb.length >= 4 && (na.includes(nb) || nb.includes(na))) return "similar";

    const ta = new Set(statementTokens(a));
    const tb = new Set(statementTokens(b));
    if (ta.size === 0 || tb.size === 0) return null;
    let common = 0;
    for (const t of ta) if (tb.has(t)) common += 1;
    const overlap = common / Math.min(ta.size, tb.size);
    return overlap >= 0.6 ? "similar" : null;
}

export function findHistoryMatch(
    description: string,
    candidates: ExistingTx[]
): { tx: ExistingTx; exact: boolean } | null {
    let similar: ExistingTx | null = null;
    for (const tx of candidates) {
        const m = matchDescription(description, tx.description);
        if (m === "exact") return { tx, exact: true };
        if (m === "similar" && !similar) similar = tx;
    }
    return similar ? { tx: similar, exact: false } : null;
}

// =========================================================
// Detecção de recorrência (possível conta fixa)
// =========================================================

export function recurrenceKey(description: string, absCents: number, type: StatementType): string {
    const tokens = statementTokens(description);
    const base = tokens.length > 0 ? tokens.slice().sort().join(" ") : normalizeStatementText(description);
    if (!base) return "";
    return `${type}|${Math.abs(Math.round(absCents))}|${base}`;
}

export type RecurrenceInput = {
    description: string;
    date: string;
    cents: number; // com sinal
    type: StatementType;
};

export type RecurringCandidate = {
    key: string;
    description: string;
    cents: number; // positivo
    type: StatementType;
    dayOfMonth: number;
    occurrences: number;
    lastDate: string;
};

function daysBetweenISO(fromISO: string, toISO: string): number {
    const [fy, fm, fd] = fromISO.split("-").map(Number);
    const [ty, tm, td] = toISO.split("-").map(Number);
    return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86400000);
}

/**
 * Agrupa lançamentos do extrato + histórico com mesmo valor e descrição parecida,
 * em meses seguidos (25 a 36 dias entre cobranças). Só sugere grupos que tenham
 * pelo menos um lançamento vindo do arquivo importado.
 */
export function detectRecurringCandidates(
    imported: RecurrenceInput[],
    history: RecurrenceInput[],
    existingRecurring: { description: string; cents: number; type: StatementType }[] = []
): RecurringCandidate[] {
    const existingKeys = new Set(
        existingRecurring.map((r) => recurrenceKey(r.description, Math.abs(Math.round(r.cents)), r.type))
    );

    type Entry = { description: string; date: string; fromImport: boolean };
    const groups = new Map<string, Entry[]>();

    function add(entry: RecurrenceInput, fromImport: boolean) {
        if (!entry.cents) return;
        const key = recurrenceKey(entry.description, Math.abs(entry.cents), entry.type);
        if (!key) return;
        const list = groups.get(key) ?? [];
        list.push({ description: entry.description, date: entry.date, fromImport });
        groups.set(key, list);
    }

    for (const row of imported) add(row, true);
    for (const row of history) add(row, false);

    const candidates: RecurringCandidate[] = [];

    for (const [key, entries] of groups) {
        if (existingKeys.has(key)) continue;
        if (!entries.some((e) => e.fromImport)) continue;

        // remove duplicatas do mesmo dia (ex.: histórico + arquivo)
        const byDate = new Map<string, Entry>();
        for (const entry of entries) {
            const current = byDate.get(entry.date);
            if (!current || (entry.fromImport && !current.fromImport)) {
                byDate.set(entry.date, entry);
            }
        }
        const ordered = [...byDate.values()].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
        if (ordered.length < 2) continue;

        const months = new Set(ordered.map((e) => e.date.slice(0, 7)));
        if (months.size < 2) continue;

        let monthly = true;
        for (let i = 1; i < ordered.length; i += 1) {
            const gap = daysBetweenISO(ordered[i - 1].date, ordered[i].date);
            if (gap < 25 || gap > 36) {
                monthly = false;
                break;
            }
        }
        if (!monthly) continue;

        const latest = ordered[ordered.length - 1];
        const [, centsPart] = key.split("|");
        const type = key.split("|")[0] as StatementType;
        candidates.push({
            key,
            description: latest.description.slice(0, MAX_DESCRIPTION),
            cents: Number(centsPart),
            type,
            dayOfMonth: Number(latest.date.slice(8, 10)),
            occurrences: ordered.length,
            lastDate: latest.date,
        });
    }

    return candidates.sort((a, b) => b.occurrences - a.occurrences || a.description.localeCompare(b.description));
}
