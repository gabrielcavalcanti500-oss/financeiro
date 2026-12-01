import { daysBetweenISO, invoiceDueISO } from "./dates";
import { sumMoney } from "./money";

export type InvoiceRow = {
    card_id: string;
    invoice_year: number;
    invoice_month: number;
    total: number | string;
    paid: number | string;
};

export type NextInvoice = {
    year: number;
    month: number;
    remaining: number;
    dueISO: string;
    daysLeft: number;
};

/** A fatura mais antiga do cartão que ainda tem valor a pagar. */
export function nextOpenInvoice(
    invoices: InvoiceRow[],
    cardId: string,
    closingDay: number,
    dueDay: number,
    today: string
): NextInvoice | null {
    const next = invoices
        .filter((i) => i.card_id === cardId && Math.round((Number(i.total) - Number(i.paid)) * 100) > 0)
        .sort((a, b) => a.invoice_year - b.invoice_year || a.invoice_month - b.invoice_month)[0];
    if (!next) return null;

    const dueISO = invoiceDueISO(next.invoice_year, next.invoice_month, closingDay, dueDay);
    return {
        year: next.invoice_year,
        month: next.invoice_month,
        remaining: sumMoney([Number(next.total), -Number(next.paid)]),
        dueISO,
        daysLeft: daysBetweenISO(today, dueISO),
    };
}