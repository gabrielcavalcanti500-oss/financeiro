"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import {
    CalendarCheck,
    CalendarClock,
    CalendarDays,
    CalendarRange,
    ChevronRight,
    CircleAlert,
    CircleCheck,
    CreditCard,
    ListChecks,
    LoaderCircle,
    Repeat,
    X,
    type LucideIcon,
} from "@/components/ui/icons";
import { setTransactionPaid } from "@/app/(dashboard)/a-pagar/actions";
import { addDaysISO, daysBetweenISO, formatDateBR, shortMonthLabel } from "@/lib/finance/dates";
import { dueText } from "@/lib/finance/due";
import { formatBRL, sumMoney } from "@/lib/finance/money";
import { BillRow, DUE_PILL_CLASS, type Bill } from "./bill-row";

export type InvoiceItem = {
    cardId: string;
    cardName: string;
    year: number;
    month: number;
    remaining: number;
    dueISO: string;
};

type Item = { date: string; bill?: Bill; invoice?: InvoiceItem };

type Toast = { ids: string[]; mode: "paid" | "undone" };

const LIST =
    "divide-y divide-slate-100 overflow-hidden rounded-3xl border border-gray-200/70 bg-white/90 shadow-[0_18px_45px_-28px_rgba(15,50,95,0.35)] backdrop-blur-sm dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-900";

function InvoiceRow({ inv, today }: { inv: InvoiceItem; today: string }) {
    const due = dueText(daysBetweenISO(today, inv.dueISO), "expense");
    return (
        <li>
            <Link
                href={`/cartoes/${inv.cardId}?ano=${inv.year}&mes=${inv.month}`}
                className="group flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3.5 transition hover:bg-emerald-50/40 dark:hover:bg-gray-800/40 sm:flex-nowrap sm:gap-x-3.5 sm:px-5"
            >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400 sm:h-11 sm:w-11">
                    <CreditCard className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                    <p className="flex min-w-0 items-center gap-1.5 text-sm font-semibold text-slate-800 dark:text-gray-100">
                        <span className="truncate">Fatura {inv.cardName}</span>
                        <span className="shrink-0 rounded-full bg-indigo-50 px-2 py-0.5 text-[10.5px] font-semibold capitalize leading-none text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                            {shortMonthLabel(inv.year, inv.month)}
                        </span>
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-slate-500 dark:text-gray-400">
                        <span className="whitespace-nowrap">Vence {formatDateBR(inv.dueISO)}</span>
                        <span
                            className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-semibold leading-none ${DUE_PILL_CLASS[due.tone]}`}
                        >
                            {due.text}
                        </span>
                    </div>
                </div>
                <div className="flex w-full shrink-0 items-center justify-between gap-3 pl-13 sm:w-auto sm:justify-end sm:pl-0">
                    <span className="shrink-0 text-sm font-bold tabular-nums text-rose-500 dark:text-rose-400">
                        −{formatBRL(inv.remaining)}
                    </span>
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 transition group-hover:bg-emerald-100 group-hover:text-emerald-600 dark:group-hover:bg-emerald-950/60 dark:group-hover:text-emerald-400">
                        <ChevronRight className="h-4 w-4" />
                    </span>
                </div>
            </Link>
        </li>
    );
}

type SectionMeta = {
    title: string;
    list: Item[];
    icon: LucideIcon;
    badge: string;
    titleColor: string;
};

export function BillsView({
    today,
    bills,
    invoiceItems,
}: {
    today: string;
    bills: Bill[];
    invoiceItems: InvoiceItem[];
}) {
    const [selecting, setSelecting] = useState(false);
    const [selected, setSelected] = useState<string[]>([]);
    const [toast, setToast] = useState<Toast | null>(null);
    const [pending, startTransition] = useTransition();

    useEffect(() => {
        if (!toast) return;
        const timer = window.setTimeout(() => setToast(null), toast.mode === "paid" ? 10000 : 3500);
        return () => window.clearTimeout(timer);
    }, [toast]);

    const items: Item[] = [
        ...bills.map((bill): Item => ({ date: bill.transaction_date, bill })),
        ...invoiceItems.map((invoice): Item => ({ date: invoice.dueISO, invoice })),
    ].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

    const weekEnd = addDaysISO(today, 7);
    const monthEnd = addDaysISO(today, 30);

    const overdue = items.filter((i) => i.date < today);
    const week = items.filter((i) => i.date >= today && i.date <= weekEnd);
    const later = items.filter((i) => i.date > weekEnd);

    const amountOf = (i: Item) => (i.bill ? Number(i.bill.amount) : (i.invoice?.remaining ?? 0));
    const isPayable = (i: Item) => !i.bill || i.bill.type === "expense";

    const overduePay = sumMoney(overdue.filter(isPayable).map(amountOf));
    const next30Pay = sumMoney(items.filter((i) => i.date >= today && i.date <= monthEnd && isPayable(i)).map(amountOf));
    const next30Receive = sumMoney(
        items.filter((i) => i.date >= today && i.date <= monthEnd && !isPayable(i)).map(amountOf)
    );
    const hasOverdue = overduePay > 0;
    const nextFuture = items.find((i) => i.date >= today);

    const payableBills = bills.filter((b) => b.type === "expense");
    const selectedSet = new Set(selected);
    const selectedTotal = sumMoney(bills.filter((b) => selectedSet.has(b.id)).map((b) => Number(b.amount)));

    function toggleSelecting() {
        setSelecting((v) => !v);
        setSelected([]);
    }

    function toggleSelected(id: string) {
        setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    }

    function addPaid(ids: string[]) {
        if (ids.length === 0) return;
        setSelected((prev) => prev.filter((id) => !ids.includes(id)));
        setToast((prev) => ({
            ids: Array.from(new Set([...(prev?.mode === "paid" ? prev.ids : []), ...ids])),
            mode: "paid",
        }));
    }

    function paySelected() {
        if (selected.length === 0 || pending) return;
        const ids = [...selected];
        startTransition(async () => {
            const results = await Promise.all(ids.map((id) => setTransactionPaid(id, true)));
            const ok = ids.filter((_, i) => !results[i].error);
            const firstError = results.find((r) => r.error)?.error;
            if (ok.length > 0) addPaid(ok);
            setSelected((prev) => prev.filter((id) => !ok.includes(id)));
            setSelecting(false);
            if (firstError) window.alert(firstError);
        });
    }

    function undo() {
        if (!toast || toast.mode !== "paid" || pending) return;
        const ids = toast.ids;
        startTransition(async () => {
            const results = await Promise.all(ids.map((id) => setTransactionPaid(id, false)));
            const firstError = results.find((r) => r.error)?.error;
            if (firstError) {
                window.alert(firstError);
                return;
            }
            setToast({ ids: [], mode: "undone" });
        });
    }

    const renderItem = (i: Item) => {
        if (i.bill) {
            const bill = i.bill;
            return (
                <BillRow
                    key={`b-${bill.id}`}
                    bill={bill}
                    today={today}
                    selectable={selecting && bill.type === "expense"}
                    selected={selectedSet.has(bill.id)}
                    onSelectChange={() => toggleSelected(bill.id)}
                    showPay={!selecting}
                    onPaid={() => addPaid([bill.id])}
                />
            );
        }
        if (i.invoice) {
            return (
                <InvoiceRow
                    key={`i-${i.invoice.cardId}-${i.invoice.year}-${i.invoice.month}`}
                    inv={i.invoice}
                    today={today}
                />
            );
        }
        return null;
    };

    const sections: SectionMeta[] = [
        {
            title: "Atrasadas",
            list: overdue,
            icon: CircleAlert,
            badge: "bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400",
            titleColor: "text-rose-700 dark:text-rose-400",
        },
        {
            title: "Próximos 7 dias",
            list: week,
            icon: CalendarDays,
            badge: "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400",
            titleColor: "text-slate-700 dark:text-gray-200",
        },
        {
            title: "Depois",
            list: later,
            icon: CalendarRange,
            badge: "bg-emerald-100 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400",
            titleColor: "text-slate-700 dark:text-gray-200",
        },
    ];

    return (
        <div className="space-y-5 sm:space-y-6">
            <section
                className="relative overflow-hidden rounded-[2rem] p-5 text-white shadow-[0_30px_60px_-28px_rgba(15,50,95,0.7)] ring-1 ring-white/10 sm:p-7"
                style={{
                    backgroundImage: hasOverdue
                        ? "linear-gradient(125deg, #4c0519 0%, #881337 48%, #be123c 100%)"
                        : "linear-gradient(125deg, #0c162a 0%, #123a5c 48%, #0b86d4 100%)",
                }}
            >
                <div aria-hidden className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
                <div aria-hidden className="pointer-events-none absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-white/5 blur-3xl" />

                <div className="relative flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-white/70">
                            <CalendarClock className="h-4 w-4 shrink-0" />
                            A pagar nos próximos 30 dias
                        </p>
                        <p className="mt-2 text-3xl font-extrabold tracking-tight tabular-nums sm:text-4xl">
                            {formatBRL(next30Pay)}
                        </p>
                    </div>
                    <span
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${hasOverdue
                            ? "bg-white/15 text-rose-50"
                            : "bg-emerald-400/20 text-emerald-100"
                            }`}
                    >
                        {hasOverdue ? <CircleAlert className="h-3.5 w-3.5" /> : <CircleCheck className="h-3.5 w-3.5" />}
                        {hasOverdue ? `${overdue.filter(isPayable).length} em atraso` : "Em dia"}
                    </span>
                </div>

                <div className="relative mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
                    <div className="rounded-2xl border border-white/10 bg-white/10 px-3.5 py-3 backdrop-blur-sm">
                        <p className="text-[10.5px] font-semibold uppercase tracking-wide text-white/65">
                            A receber · 30 dias
                        </p>
                        <p className="mt-1 text-base font-bold tabular-nums sm:text-lg">{formatBRL(next30Receive)}</p>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-white/10 px-3.5 py-3 backdrop-blur-sm">
                        <p className="text-[10.5px] font-semibold uppercase tracking-wide text-white/65">Atrasadas</p>
                        <p className="mt-1 text-base font-bold tabular-nums sm:text-lg">
                            {hasOverdue ? formatBRL(overduePay) : "Em dia"}
                        </p>
                    </div>
                    <div className="col-span-2 rounded-2xl border border-white/10 bg-white/10 px-3.5 py-3 backdrop-blur-sm sm:col-span-1">
                        <p className="text-[10.5px] font-semibold uppercase tracking-wide text-white/65">
                            Próximo vencimento
                        </p>
                        <p className="mt-1 text-base font-bold tabular-nums sm:text-lg">
                            {nextFuture ? formatDateBR(nextFuture.date).slice(0, 5) : "—"}
                        </p>
                    </div>
                </div>
            </section>

            {items.length === 0 ? (
                <div className="animate-fade-up rounded-3xl border border-dashed border-emerald-300/70 bg-white/70 p-8 text-center backdrop-blur-sm dark:border-emerald-900/60 dark:bg-gray-900/70">
                    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-linear-to-br from-emerald-400 to-brand-600 text-white shadow-[0_14px_28px_-14px_rgba(5,150,105,0.8)]">
                        <CalendarCheck className="h-7 w-7" />
                    </span>
                    <p className="mt-4 text-lg font-bold text-slate-900 dark:text-white">Tudo em dia por aqui</p>
                    <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500 dark:text-gray-400">
                        Nada a pagar ou receber por enquanto. Cadastre suas contas fixas para acompanhar os próximos vencimentos.
                    </p>
                    <Link
                        href="/a-pagar/fixas"
                        className="mt-5 inline-flex items-center gap-2 rounded-full bg-linear-to-r from-brand-600 to-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-[0_14px_28px_-14px_rgba(11,134,212,0.9)] transition hover:brightness-105 active:scale-95"
                    >
                        <Repeat className="h-4 w-4" />
                        Cadastrar conta fixa
                    </Link>
                </div>
            ) : (
                <>
                    {payableBills.length > 0 && (
                        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                            <p className="text-xs font-medium text-slate-500 dark:text-gray-400">
                                {selecting
                                    ? "Marque as contas que já foram pagas."
                                    : "Pague várias contas de uma vez."}
                            </p>
                            <button
                                type="button"
                                onClick={toggleSelecting}
                                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition active:scale-95 ${selecting
                                    ? "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
                                    : "border-emerald-200 bg-white text-emerald-700 shadow-sm hover:bg-emerald-50 dark:border-emerald-900/60 dark:bg-gray-900 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
                                    }`}
                            >
                                {selecting ? <X className="h-3.5 w-3.5" /> : <ListChecks className="h-3.5 w-3.5" />}
                                {selecting ? "Cancelar" : "Selecionar"}
                            </button>
                        </div>
                    )}

                    {sections
                        .filter((s) => s.list.length > 0)
                        .map((s) => {
                            const secPay = sumMoney(s.list.filter(isPayable).map(amountOf));
                            const secReceive = sumMoney(s.list.filter((i) => !isPayable(i)).map(amountOf));
                            const Icon = s.icon;
                            return (
                                <section key={s.title} className="animate-fade-up">
                                    <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1">
                                        <h2 className={`flex items-center gap-2 text-sm font-bold ${s.titleColor}`}>
                                            <span className={`flex h-7 w-7 items-center justify-center rounded-full ${s.badge}`}>
                                                <Icon className="h-3.5 w-3.5" />
                                            </span>
                                            {s.title}
                                            <span className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-semibold text-slate-500 ring-1 ring-slate-900/5 dark:bg-gray-900 dark:text-gray-400 dark:ring-white/10">
                                                {s.list.length}
                                            </span>
                                        </h2>
                                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500 dark:text-gray-400">
                                            {secPay > 0 && (
                                                <span>
                                                    A pagar{" "}
                                                    <span className="font-bold tabular-nums text-slate-700 dark:text-gray-200">
                                                        {formatBRL(secPay)}
                                                    </span>
                                                </span>
                                            )}
                                            {secReceive > 0 && (
                                                <span className="text-emerald-600 dark:text-emerald-400">
                                                    A receber{" "}
                                                    <span className="font-bold tabular-nums">{formatBRL(secReceive)}</span>
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <ul className={LIST}>{s.list.map(renderItem)}</ul>
                                </section>
                            );
                        })}

                    {selecting && (
                        <div className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 rounded-2xl border border-slate-200/80 bg-white/95 p-2.5 shadow-[0_18px_40px_-22px_rgba(15,50,95,0.55)] backdrop-blur-xl dark:border-gray-800 dark:bg-gray-900/95 md:bottom-6">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="min-w-0 px-1">
                                    <p className="text-sm font-bold text-slate-800 dark:text-gray-100">
                                        {selected.length} selecionada{selected.length === 1 ? "" : "s"}
                                    </p>
                                    <p className="text-xs text-slate-500 dark:text-gray-400">
                                        Total <span className="font-semibold tabular-nums">{formatBRL(selectedTotal)}</span>
                                    </p>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <button
                                        type="button"
                                        onClick={toggleSelecting}
                                        aria-label="Cancelar seleção"
                                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 dark:hover:bg-gray-800"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={paySelected}
                                        disabled={selected.length === 0 || pending}
                                        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-linear-to-r from-emerald-600 to-teal-600 px-4 text-xs font-bold text-white shadow-[0_12px_25px_-14px_rgba(5,150,105,0.9)] transition hover:brightness-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {pending ? (
                                            <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                                        ) : (
                                            <CircleCheck className="h-3.5 w-3.5" />
                                        )}
                                        {pending ? "Pagando..." : "Pagar selecionadas"}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </>
            )}

            {toast && (
                <div className="fixed inset-x-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-md md:inset-x-auto md:bottom-6 md:right-6 md:mx-0">
                    <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200/80 bg-white/95 p-2.5 pl-3.5 shadow-[0_20px_45px_-20px_rgba(15,50,95,0.5)] backdrop-blur-xl dark:border-emerald-900/60 dark:bg-gray-900/95">
                        <CircleCheck className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <p className="min-w-0 flex-1 text-sm font-semibold text-slate-800 dark:text-gray-100">
                            {toast.mode === "paid"
                                ? `${toast.ids.length} lançamento${toast.ids.length === 1 ? "" : "s"} concluído${toast.ids.length === 1 ? "" : "s"}`
                                : "Ação desfeita"}
                        </p>
                        {toast.mode === "paid" && (
                            <button
                                type="button"
                                onClick={undo}
                                disabled={pending}
                                className="shrink-0 rounded-full px-3 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-50 dark:text-emerald-400 dark:hover:bg-emerald-950/50"
                            >
                                Desfazer
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => setToast(null)}
                            aria-label="Fechar aviso"
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 dark:hover:bg-gray-800"
                        >
                            <X className="h-3.5 w-3.5" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
