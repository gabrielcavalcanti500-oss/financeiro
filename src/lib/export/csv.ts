// Utilitários de CSV compartilhados pela exportação de dados.
// O separador é ";" e o arquivo começa com BOM para abrir direto no Excel em pt-BR.

export type CsvValue = string | number | null | undefined;

export type CsvColumn<T> = {
    header: string;
    value: (row: T) => CsvValue;
};

function escapeCell(value: CsvValue): string {
    if (value === null || value === undefined) return "";
    let text = String(value);
    // Evita que a planilha interprete textos como fórmula.
    if (/^[=+@\t\r]/.test(text)) text = `'${text}`;
    if (/[";\r\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
    return text;
}

export function toCsv<T>(rows: T[], columns: CsvColumn<T>[]): string {
    const header = columns.map((column) => escapeCell(column.header)).join(";");
    const lines = rows.map((row) =>
        columns.map((column) => escapeCell(column.value(row))).join(";")
    );
    return `\uFEFF${[header, ...lines].join("\r\n")}\r\n`;
}

/** Valor numérico no formato brasileiro, com vírgula decimal ("1234.56" -> "1234,56"). */
export function csvMoney(value: number | string | null | undefined, signed = false): string {
    if (value === null || value === undefined || value === "") return "";
    const number = typeof value === "number" ? value : Number(value);
    if (!Number.isFinite(number)) return "";
    const formatted = Math.abs(number).toFixed(2).replace(".", ",");
    return signed && number < 0 ? `-${formatted}` : formatted;
}

/** Data "2026-11-01" -> "11/2026". */
export function csvMonth(value: string | null | undefined): string {
    if (!value) return "";
    const [year, month] = value.split("-");
    return year && month ? `${month}/${year}` : value;
}

/** Timestamp ISO -> data "dd/mm/aaaa" (sem depender do fuso do navegador). */
export function csvDate(value: string | null | undefined): string {
    if (!value) return "";
    const [year, month, day] = value.slice(0, 10).split("-");
    return year && month && day ? `${day}/${month}/${year}` : value;
}
