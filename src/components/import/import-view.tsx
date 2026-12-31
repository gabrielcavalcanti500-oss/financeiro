"use client";

import { useMemo, useState, useTransition, type DragEvent } from "react";
import Link from "next/link";
import {
    ArrowDownRight,
    ArrowUpRight,
    CalendarDays,
    Check,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    CircleAlert,
    CircleCheck,
    ClipboardPaste,
    CreditCard,
    FileText,
    FileUp,
    Info,
    Landmark,
    ListChecks,
    LoaderCircle,
    Repeat,
    RotateCcw,
    ShieldCheck,
    Sparkles,
    Upload,
    X,
} from "@/components/ui/icons";
import { createRecurring } from "@/app/(dashboard)/a-pagar/actions";
import { importStatement } from "@/app/(dashboard)/importar/actions";
import { BankMark } from "@/components/ui/bank-mark";
import { formatDateBR, invoiceMonthFor, monthLabel, shiftMonth } from "@/lib/finance/dates";
import { formatBRL } from "@/lib/finance/money";
import {
    MAX_IMPORT_FILE_BYTES,
    MAX_IMPORT_ROWS,
    centsToDecimalString,
    createCategoryMatcher,
    decodeStatementBuffer,
    detectRecurringCandidates,
    findHistoryMatch,
    historyDedupeKey,
    normalizeStatementText,
    parseStatement,
    type CategorySuggestion,
    type ExistingTx,
    type ImportMode,
    type RecurrenceInput,
    type RecurringCandidate,
    type StatementFormat,
    type StatementType,
} from "@/lib/finance/statement-import";

export type ImportAccount = { id: string; name: string; type?: string | null };
export type ImportCard = { id: string; name: string; closing_day: number; due_day?: number | null };
export type ImportCategory = { id: string; name: string; type: StatementType; color: string };
export type ImportHistoryTx = {
    id: string;
    description: string;
    date: string;
    cents: number;
    type: StatementType;
    categoryId: string | null;
    accountId: string | null;
    cardId: string | null;
    installmentsCount: number | null;
};
export type ExistingRecurring = { description: string; cents: number; type: StatementType };

function pad2(value: number): string {
    return String(value).padStart(2, "0");
}

/** "YYYY-MM" do mês de fechamento que recebe uma compra na data informada. */
function invoiceValueFromDate(dateISO: string, closingDay: number): string {
    const { year, month } = invoiceMonthFor(dateISO, closingDay);
    return `${year}-${pad2(month)}`;
}

function parseInvoiceValue(value: string): { year: number; month: number } | null {
    const match = /^(\d{4})-(\d{2})$/.exec(value);
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    if (month < 1 || month > 12) return null;
    return { year, month };
}

type PreviewRow = {
    localId: string;
    date: string;
    description: string;
    cents: number; // com sinal
    type: StatementType;
    fitid?: string;
    include: boolean;
    categoryId: string;
    categorySource: CategorySuggestion["source"] | null;
    installmentNumber?: number;
    installmentsCount?: number;
};

type DuplicateInfo =
    | { kind: "existing"; exact: boolean }
    | { kind: "file"; reason: "fitid" | "same" };

type ParseMeta = {
    format: StatementFormat;
    fileName: string;
    warnings: string[];
    ignored: number;
};

type RowFilter = "all" | "new" | "dup";

type RecurringChoice = RecurringCandidate & {
    include: boolean;
    categoryId: string;
    clamped: boolean;
};

type ImportSummary = {
    mode: ImportMode;
    imported: number;
    skipped: number;
    destinationName: string;
    recurringCreated: number;
    recurringFailed: string[];
    startMonthLabel: string;
    linkYear: number;
    linkMonth: number;
    cardId?: string;
    invoiceYear?: number;
    invoiceMonth?: number;
};

const LIST =
    "divide-y divide-slate-100 overflow-hidden rounded-3xl border border-gray-200/70 bg-white/90 shadow-[0_18px_45px_-28px_rgba(15,50,95,0.35)] backdrop-blur-sm dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-900/90";

const ALERT =
    "flex items-start gap-2.5 rounded-2xl border border-rose-200/80 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300";

function computeDuplicates(
    rows: PreviewRow[],
    accountId: string,
    historyIndex: Map<string, ExistingTx[]>
): Map<string, DuplicateInfo> {
    const flags = new Map<string, DuplicateInfo>();
    const seenFitid = new Set<string>();
    const seenSignature = new Set<string>();

    for (const row of rows) {
        let info: DuplicateInfo | null = null;

        if (row.fitid) {
            if (seenFitid.has(row.fitid)) info = { kind: "file", reason: "fitid" };
            else seenFitid.add(row.fitid);
        } else {
            const sig = `${row.date}|${Math.abs(row.cents)}|${row.type}|${normalizeStatementText(row.description)}`;
            if (seenSignature.has(sig)) info = { kind: "file", reason: "same" };
            else seenSignature.add(sig);
        }

        if (!info && accountId) {
            const candidates = historyIndex.get(historyDedupeKey(accountId, row.date, row.cents, row.type));
            if (candidates) {
                const match = findHistoryMatch(row.description, candidates);
                if (match) info = { kind: "existing", exact: match.exact };
            }
        }

        if (info) flags.set(row.localId, info);
    }
    return flags;
}

function duplicateLabel(info: DuplicateInfo, mode: ImportMode): string {
    if (info.kind === "existing") {
        if (mode === "card") return info.exact ? "Já existe nesta fatura" : "Parece já existir nesta fatura";
        return info.exact ? "Já existe nesta conta" : "Parece já existir nesta conta";
    }
    return info.reason === "fitid" ? "Repetido no arquivo (mesmo ID)" : "Linha repetida no arquivo";
}

function SelectionBox({
    checked,
    onClick,
    label,
}: {
    checked: boolean;
    onClick: () => void;
    label: string;
}) {
    return (
        <button
            type="button"
            role="checkbox"
            aria-checked={checked}
            aria-label={label}
            onClick={onClick}
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition active:scale-90 ${
                checked
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : "border-slate-300 bg-white text-transparent hover:border-emerald-400 dark:border-gray-600 dark:bg-gray-900"
            }`}
        >
            <Check className="h-3.5 w-3.5" strokeWidth={3} />
        </button>
    );
}

function PreviewRowItem({
    row,
    mode,
    duplicate,
    categories,
    onToggle,
    onCategoryChange,
}: {
    row: PreviewRow;
    mode: ImportMode;
    duplicate: DuplicateInfo | undefined;
    categories: ImportCategory[];
    onToggle: (localId: string) => void;
    onCategoryChange: (localId: string, categoryId: string) => void;
}) {
    const isIncome = row.type === "income";
    const rowCategories = categories.filter((c) => c.type === row.type);
    const selectedCategory = rowCategories.find((c) => c.id === row.categoryId);
    const sourceLabel =
        row.categorySource === "history"
            ? "Sugerida pelo seu histórico"
            : row.categorySource === "file"
              ? "Categoria do arquivo"
              : "Sugerida automaticamente";

    return (
        <li
            className={`px-4 py-3.5 transition sm:px-5 ${
                row.include ? "" : "bg-slate-50/50 dark:bg-gray-950/20"
            } ${duplicate && row.include ? "bg-amber-50/50 dark:bg-amber-950/10" : ""}`}
        >
            <div className="flex items-start gap-3">
                <div className="pt-0.5">
                    <SelectionBox
                        checked={row.include}
                        onClick={() => onToggle(row.localId)}
                        label={`Incluir ${row.description}`}
                    />
                </div>

                <span
                    className={`hidden h-10 w-10 shrink-0 items-center justify-center rounded-full sm:flex ${
                        isIncome
                            ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400"
                            : "bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400"
                    }`}
                >
                    {isIncome ? <ArrowUpRight className="h-5 w-5" /> : <ArrowDownRight className="h-5 w-5" />}
                </span>

                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                        <p
                            className={`min-w-0 flex-1 basis-48 break-words text-sm font-semibold ${
                                row.include
                                    ? "text-slate-800 dark:text-gray-100"
                                    : "text-slate-400 line-through decoration-slate-300 dark:text-gray-500 dark:decoration-gray-700"
                            }`}
                        >
                            {row.description}
                        </p>
                        <span
                            className={`shrink-0 text-sm font-bold tabular-nums ${
                                isIncome
                                    ? "text-emerald-600 dark:text-emerald-400"
                                    : "text-rose-500 dark:text-rose-400"
                            } ${row.include ? "" : "opacity-50"}`}
                        >
                            {isIncome ? "+" : "−"}
                            {formatBRL(Math.abs(row.cents) / 100)}
                        </span>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-gray-400">
                        <span className="inline-flex items-center gap-1 whitespace-nowrap">
                            <CalendarDays className="h-3.5 w-3.5" />
                            {formatDateBR(row.date)}
                        </span>

                        {duplicate && (
                            <span
                                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold leading-none ${
                                    duplicate.kind === "existing"
                                        ? "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400"
                                        : "bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400"
                                }`}
                            >
                                <CircleAlert className="h-3 w-3" />
                                {duplicateLabel(duplicate, mode)}
                            </span>
                        )}

                        {row.installmentNumber && row.installmentsCount && row.installmentsCount > 1 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10.5px] font-semibold leading-none text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
                                <CreditCard className="h-3 w-3" />
                                Parcela {row.installmentNumber}/{row.installmentsCount}
                            </span>
                        )}

                        {row.categorySource && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10.5px] font-semibold leading-none text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">
                                <Sparkles className="h-3 w-3" />
                                {sourceLabel}
                            </span>
                        )}
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                        <div className="relative w-full sm:w-60">
                            {selectedCategory && (
                                <span
                                    aria-hidden
                                    className="pointer-events-none absolute left-3 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full"
                                    style={{ backgroundColor: selectedCategory.color }}
                                />
                            )}
                            <select
                                value={row.categoryId}
                                onChange={(e) => onCategoryChange(row.localId, e.target.value)}
                                aria-label={`Categoria de ${row.description}`}
                                className={`h-9 w-full appearance-none rounded-full border border-slate-200 bg-white pr-8 text-xs font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-200 ${
                                    selectedCategory ? "pl-7" : "pl-3.5"
                                }`}
                            >
                                <option value="">Sem categoria</option>
                                {rowCategories.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name}
                                    </option>
                                ))}
                            </select>
                            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                        </div>
                        {!row.include && (
                            <span className="text-[11px] font-medium text-slate-400 dark:text-gray-500">
                                Não será importado
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </li>
    );
}

type Props = {
    accounts: ImportAccount[];
    cards: ImportCard[];
    categories: ImportCategory[];
    history: ImportHistoryTx[];
    existingRecurring: ExistingRecurring[];
    today: string;
    initialCardId?: string;
};

export function ImportView({
    accounts,
    cards,
    categories,
    history,
    existingRecurring,
    today,
    initialCardId,
}: Props) {
    const initialCard = initialCardId ? cards.find((card) => card.id === initialCardId) : undefined;
    const [mode, setMode] = useState<ImportMode>(initialCard ? "card" : "account");
    const [accountId, setAccountId] = useState(accounts.length === 1 ? accounts[0].id : "");
    const [cardId, setCardId] = useState(initialCard?.id ?? "");
    const [invoiceMonth, setInvoiceMonth] = useState(() =>
        initialCard ? invoiceValueFromDate(today, initialCard.closing_day) : ""
    );
    const [rows, setRows] = useState<PreviewRow[]>([]);
    const [recurringChoices, setRecurringChoices] = useState<RecurringChoice[]>([]);
    const [parseInfo, setParseInfo] = useState<ParseMeta | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [dragActive, setDragActive] = useState(false);
    const [pasteOpen, setPasteOpen] = useState(false);
    const [pasteText, setPasteText] = useState("");
    const [filter, setFilter] = useState<RowFilter>("all");
    const [result, setResult] = useState<ImportSummary | null>(null);
    const [pendingImport, startTransition] = useTransition();

    const selectedCard = cards.find((card) => card.id === cardId);
    const invoiceParts = parseInvoiceValue(invoiceMonth);
    const targetKey = mode === "account" ? accountId : cardId;

    const matcher = useMemo(() => {
        const compactHistory: { description: string; type: StatementType; categoryId: string }[] = [];
        for (const entry of history) {
            if (entry.categoryId) {
                compactHistory.push({
                    description: entry.description,
                    type: entry.type,
                    categoryId: entry.categoryId,
                });
            }
        }
        return createCategoryMatcher(compactHistory, categories);
    }, [history, categories]);

    const historyIndex = useMemo(() => {
        const map = new Map<string, ExistingTx[]>();
        for (const entry of history) {
            const ownerKey = entry.accountId ?? entry.cardId;
            if (!ownerKey) continue;
            const tx: ExistingTx = {
                id: entry.id,
                description: entry.description,
                date: entry.date,
                type: entry.type,
                cents: entry.cents,
                accountId: ownerKey,
            };
            const key = historyDedupeKey(ownerKey, entry.date, entry.cents, entry.type);
            const list = map.get(key);
            if (list) list.push(tx);
            else map.set(key, [tx]);
        }
        return map;
    }, [history]);

    const duplicates = useMemo(() => computeDuplicates(rows, targetKey, historyIndex), [rows, targetKey, historyIndex]);

    const [todayYear, todayMonth] = today.split("-").map(Number);
    const nextMonth = shiftMonth(Number.isFinite(todayYear) ? todayYear : 2026, Number.isFinite(todayMonth) ? todayMonth : 1, 1);
    const nextMonthValue = `${nextMonth.year}-${String(nextMonth.month).padStart(2, "0")}`;
    const nextMonthLabel = monthLabel(nextMonth.year, nextMonth.month);

    const rowCount = rows.length;
    const duplicateCount = duplicates.size;
    const newCount = rowCount - duplicateCount;
    const visibleRows = rows.filter((row) => {
        if (filter === "dup") return duplicates.has(row.localId);
        if (filter === "new") return !duplicates.has(row.localId);
        return true;
    });
    const includedRows = rows.filter((row) => row.include);
    const selectedCount = includedRows.length;
    const selectedRecurring = recurringChoices.filter((c) => c.include);

    const fileTotals = rows.reduce(
        (acc, row) => {
            if (row.cents > 0) acc.income += row.cents;
            else acc.expense += Math.abs(row.cents);
            return acc;
        },
        { income: 0, expense: 0 }
    );
    const selectedTotals = includedRows.reduce(
        (acc, row) => {
            if (row.cents > 0) acc.income += row.cents;
            else acc.expense += Math.abs(row.cents);
            return acc;
        },
        { income: 0, expense: 0 }
    );

    const sortedDates = rows.map((row) => row.date).sort();
    const periodStart = sortedDates[0];
    const periodEnd = sortedDates[sortedDates.length - 1];

    const canUpload =
        mode === "account"
            ? accounts.length > 0 && accountId !== ""
            : cards.length > 0 && cardId !== "" && invoiceMonth !== "";

    const installmentCount = rows.filter((row) => (row.installmentsCount ?? 0) > 1).length;

    function validateTarget(action: string): boolean {
        if (mode === "account" && !accountId) {
            setError(`Escolha a conta de destino antes de ${action}.`);
            return false;
        }
        if (mode === "card" && !cardId) {
            setError(`Escolha o cartão de destino antes de ${action}.`);
            return false;
        }
        if (mode === "card" && !invoiceMonth) {
            setError(`Escolha a fatura de destino antes de ${action}.`);
            return false;
        }
        return true;
    }

    function clearStatement() {
        setRows([]);
        setRecurringChoices([]);
        setParseInfo(null);
        setError(null);
        setFilter("all");
        setPasteText("");
        setPasteOpen(false);
    }

    function makeRecurringChoices(
        preview: PreviewRow[],
        nextMode: ImportMode,
        target: string
    ): RecurringChoice[] {
        const imported: RecurrenceInput[] = preview
            .filter((row) => !(row.installmentsCount && row.installmentsCount > 1))
            .filter((row) => nextMode !== "card" || row.type === "expense")
            .map((row) => ({
                description: row.description,
                date: row.date,
                cents: row.cents,
                type: row.type,
            }));
        const historyRecurrence: RecurrenceInput[] = history
            .filter((entry) =>
                nextMode === "account" ? entry.accountId === target : entry.cardId === target
            )
            .filter((entry) => !(entry.installmentsCount && entry.installmentsCount > 1))
            .map((entry) => ({
                description: entry.description,
                date: entry.date,
                cents: entry.cents,
                type: entry.type,
            }));
        const candidates = detectRecurringCandidates(imported, historyRecurrence, existingRecurring);
        return candidates.map((candidate) => {
            const suggestion = matcher(candidate.description, candidate.type);
            return {
                ...candidate,
                include: true,
                categoryId: suggestion?.categoryId ?? "",
                clamped: candidate.dayOfMonth > 28,
            };
        });
    }

    function loadStatement(text: string, fileName: string) {
        setError(null);
        setResult(null);

        const parsed = parseStatement(text, { mode });
        if (!parsed.ok) {
            setRows([]);
            setRecurringChoices([]);
            setParseInfo(null);
            setFilter("all");
            setError(parsed.error);
            return;
        }

        const preview: PreviewRow[] = parsed.rows.map((row) => {
            const suggestion = matcher(row.description, row.type, row.categoryName);
            return {
                localId: row.id,
                date: row.date,
                description: row.description,
                cents: row.cents,
                type: row.type,
                fitid: row.fitid,
                include: true,
                categoryId: suggestion?.categoryId ?? "",
                categorySource: suggestion?.source ?? null,
                installmentNumber: row.installmentNumber,
                installmentsCount: row.installmentsCount,
            };
        });

        const flags = computeDuplicates(preview, targetKey, historyIndex);
        for (const row of preview) row.include = !flags.has(row.localId);

        const choices = makeRecurringChoices(preview, mode, targetKey);

        if (mode === "card" && selectedCard) {
            const latest = preview.reduce((max, row) => (row.date > max ? row.date : max), "");
            if (latest) setInvoiceMonth(invoiceValueFromDate(latest, selectedCard.closing_day));
        }

        setParseInfo({
            format: parsed.format,
            fileName,
            warnings: parsed.warnings,
            ignored: parsed.ignored,
        });
        setRows(preview);
        setRecurringChoices(choices);
        setFilter("all");
        setPasteOpen(false);
    }

    async function handleFile(file: File | null | undefined) {
        if (!file) return;
        if (!validateTarget("enviar o arquivo")) return;
        setError(null);

        if (!/\.(ofx|csv|txt)$/i.test(file.name)) {
            setError("Formato não suportado. Use um arquivo .ofx, .csv ou .txt.");
            return;
        }
        if (file.size === 0) {
            setError("O arquivo está vazio.");
            return;
        }
        if (file.size > MAX_IMPORT_FILE_BYTES) {
            setError("Arquivo muito grande (máximo 5 MB). Exporte um período menor.");
            return;
        }

        try {
            const buffer = await file.arrayBuffer();
            loadStatement(decodeStatementBuffer(buffer), file.name);
        } catch {
            setError("Não foi possível ler o arquivo. Tente novamente.");
        }
    }

    function handleAccountChange(nextAccountId: string) {
        setAccountId(nextAccountId);
        setError(null);
        if (rows.length > 0) {
            const flags = computeDuplicates(rows, nextAccountId, historyIndex);
            setRows((prev) =>
                prev.map((row) => ({
                    ...row,
                    include: !flags.has(row.localId),
                }))
            );
            setRecurringChoices(makeRecurringChoices(rows, "account", nextAccountId));
        }
    }

    function handleCardChange(nextCardId: string) {
        setCardId(nextCardId);
        setError(null);
        const card = cards.find((c) => c.id === nextCardId);
        const latest = rows.reduce((max, row) => (row.date > max ? row.date : max), "");
        if (card) {
            setInvoiceMonth(
                latest
                    ? invoiceValueFromDate(latest, card.closing_day)
                    : invoiceValueFromDate(today, card.closing_day)
            );
        }
        if (rows.length > 0) {
            const flags = computeDuplicates(rows, nextCardId, historyIndex);
            setRows((prev) =>
                prev.map((row) => ({
                    ...row,
                    include: !flags.has(row.localId),
                }))
            );
            setRecurringChoices(makeRecurringChoices(rows, "card", nextCardId));
        }
    }

    function handleModeChange(nextMode: ImportMode) {
        if (nextMode === mode) return;
        clearStatement();
        setResult(null);
        setMode(nextMode);
        if (nextMode === "card") {
            const nextCard = selectedCard ?? (cards.length === 1 ? cards[0] : undefined);
            if (nextCard) {
                setCardId(nextCard.id);
                setInvoiceMonth(invoiceValueFromDate(today, nextCard.closing_day));
            } else {
                setCardId("");
                setInvoiceMonth("");
            }
        }
    }

    function handleInvoiceShift(delta: number) {
        const base =
            invoiceParts ??
            (selectedCard
                ? parseInvoiceValue(invoiceValueFromDate(today, selectedCard.closing_day))
                : null);
        if (!base) return;
        const next = shiftMonth(base.year, base.month, delta);
        setInvoiceMonth(`${next.year}-${pad2(next.month)}`);
        setError(null);
    }

    function handleDragOver(event: DragEvent<HTMLLabelElement>) {
        event.preventDefault();
        if (canUpload) setDragActive(true);
    }

    function handleDragLeave(event: DragEvent<HTMLLabelElement>) {
        event.preventDefault();
        setDragActive(false);
    }

    function handleDrop(event: DragEvent<HTMLLabelElement>) {
        event.preventDefault();
        setDragActive(false);
        if (!validateTarget("enviar o arquivo")) return;
        void handleFile(event.dataTransfer.files?.[0]);
    }

    function handlePasteAnalyze() {
        if (!validateTarget("analisar o texto")) return;
        if (!pasteText.trim()) {
            setError(
                mode === "card"
                    ? "Cole o conteúdo da fatura (OFX ou CSV) antes de analisar."
                    : "Cole o conteúdo do extrato (OFX ou CSV) antes de analisar."
            );
            return;
        }
        loadStatement(pasteText, "Texto colado");
    }

    function toggleRow(localId: string) {
        setRows((prev) =>
            prev.map((row) => (row.localId === localId ? { ...row, include: !row.include } : row))
        );
    }

    function changeRowCategory(localId: string, categoryId: string) {
        setRows((prev) =>
            prev.map((row) =>
                row.localId === localId ? { ...row, categoryId, categorySource: null } : row
            )
        );
    }

    function markVisible(include: boolean) {
        const ids = new Set(visibleRows.map((row) => row.localId));
        setRows((prev) => prev.map((row) => (ids.has(row.localId) ? { ...row, include } : row)));
    }

    function toggleRecurring(key: string) {
        setRecurringChoices((prev) =>
            prev.map((c) => (c.key === key ? { ...c, include: !c.include } : c))
        );
    }

    function changeRecurringCategory(key: string, categoryId: string) {
        setRecurringChoices((prev) =>
            prev.map((c) => (c.key === key ? { ...c, categoryId } : c))
        );
    }

    function handleImport() {
        if (!validateTarget("importar")) return;
        if (includedRows.length === 0) {
            setError("Selecione pelo menos um lançamento para importar.");
            return;
        }
        if (includedRows.length > MAX_IMPORT_ROWS) {
            setError(`O limite é de ${MAX_IMPORT_ROWS} lançamentos por importação.`);
            return;
        }

        const destinationName =
            mode === "account"
                ? (accounts.find((a) => a.id === accountId)?.name ?? "Conta")
                : (selectedCard?.name ?? "Cartão");
        const chosenRecurring = recurringChoices.filter((c) => c.include);
        const sharedRows = includedRows.map((row) => ({
            date: row.date,
            description: row.description,
            amount: centsToDecimalString(row.cents),
            type: mode === "card" ? ("expense" as const) : row.type,
            category_id: row.categoryId || null,
            installment_number: mode === "card" ? (row.installmentNumber ?? null) : null,
            installments_count: mode === "card" ? (row.installmentsCount ?? null) : null,
        }));
        const payload =
            mode === "account"
                ? {
                      mode: "account" as const,
                      accountId,
                      origin: parseInfo?.format,
                      rows: sharedRows,
                  }
                : {
                      mode: "card" as const,
                      cardId,
                      invoiceYear: invoiceParts!.year,
                      invoiceMonth: invoiceParts!.month,
                      origin: parseInfo?.format,
                      rows: sharedRows,
                  };
        const includedDates = includedRows.map((row) => row.date).sort();
        const latest = includedDates[includedDates.length - 1];
        const skipped = rows.length - includedRows.length;

        setError(null);
        startTransition(async () => {
            const response = await importStatement(payload);
            if (response.error) {
                setError(response.error);
                return;
            }

            let recurringCreated = 0;
            const recurringFailed: string[] = [];
            for (const candidate of chosenRecurring) {
                const formData = new FormData();
                formData.set("type", candidate.type);
                formData.set("description", candidate.description.slice(0, 100));
                formData.set("amount", centsToDecimalString(candidate.cents));
                formData.set("day", String(Math.min(candidate.dayOfMonth, 28)));
                if (mode === "card") {
                    formData.set("pay_with", "card");
                    formData.set("card_id", cardId);
                } else {
                    formData.set("pay_with", "account");
                    formData.set("account_id", accountId);
                }
                if (candidate.categoryId) formData.set("category_id", candidate.categoryId);
                formData.set("start", nextMonthValue);

                const created = await createRecurring({}, formData);
                if (created.error) recurringFailed.push(`${candidate.description}: ${created.error}`);
                else recurringCreated += 1;
            }

            const [linkYear, linkMonth] = latest
                ? latest.split("-").map(Number)
                : [nextMonth.year, nextMonth.month];

            setResult({
                mode,
                imported: response.imported ?? includedRows.length,
                skipped,
                destinationName,
                recurringCreated,
                recurringFailed,
                startMonthLabel: nextMonthLabel,
                linkYear,
                linkMonth,
                cardId: mode === "card" ? cardId : undefined,
                invoiceYear: mode === "card" ? invoiceParts!.year : undefined,
                invoiceMonth: mode === "card" ? invoiceParts!.month : undefined,
            });
            setRows([]);
            setRecurringChoices([]);
            setParseInfo(null);
            setFilter("all");
        });
    }

    if (result) {
        return (
            <div className="space-y-5 sm:space-y-6">
                <section className="animate-fade-up overflow-hidden rounded-3xl border border-emerald-200/70 bg-white/95 p-6 text-center shadow-[0_24px_50px_-28px_rgba(15,50,95,0.45)] backdrop-blur-sm dark:border-emerald-900/60 dark:bg-gray-900/95 sm:p-8">
                    <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-linear-to-br from-emerald-500 to-teal-600 text-white shadow-[0_16px_30px_-14px_rgba(5,150,105,0.8)]">
                        <CircleCheck className="h-8 w-8" />
                    </span>
                    <h2 className="mt-4 text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
                        {result.mode === "card" ? "Fatura importada!" : "Extrato importado!"}
                    </h2>
                    <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-gray-300">
                        <span className="font-bold text-slate-900 dark:text-white">
                            {result.imported} lançamento{result.imported === 1 ? "" : "s"}
                        </span>{" "}
                        adicionado{result.imported === 1 ? "" : "s"}{" "}
                        {result.mode === "card" ? (
                            <>
                                à fatura de{" "}
                                <span className="font-semibold text-slate-800 dark:text-gray-200">
                                    {result.invoiceYear && result.invoiceMonth
                                        ? monthLabel(result.invoiceYear, result.invoiceMonth)
                                        : "destino"}
                                </span>{" "}
                                do cartão{" "}
                                <span className="font-semibold text-slate-800 dark:text-gray-200">
                                    {result.destinationName}
                                </span>
                            </>
                        ) : (
                            <>
                                à conta{" "}
                                <span className="font-semibold text-slate-800 dark:text-gray-200">
                                    {result.destinationName}
                                </span>
                            </>
                        )}
                        .{result.skipped > 0 && <> {result.skipped} ficaram de fora.</>}
                    </p>

                    {result.recurringCreated > 0 && (
                        <p className="mx-auto mt-3 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
                            <Repeat className="h-3.5 w-3.5" />
                            {result.recurringCreated} conta{result.recurringCreated === 1 ? "" : "s"} fixa
                            {result.recurringCreated === 1 ? "" : "s"} criada{result.recurringCreated === 1 ? "" : "s"} a partir de{" "}
                            {result.startMonthLabel}
                        </p>
                    )}

                    {result.recurringFailed.length > 0 && (
                        <div className="mx-auto mt-4 max-w-md rounded-2xl border border-amber-200/70 bg-amber-50 px-4 py-3 text-left text-xs text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-400">
                            <p className="font-semibold">
                                Os lançamentos foram importados, mas não deu para criar{" "}
                                {result.recurringFailed.length} conta{result.recurringFailed.length === 1 ? "" : "s"} fixa:
                            </p>
                            <ul className="mt-1 list-disc space-y-0.5 pl-4">
                                {result.recurringFailed.map((message) => (
                                    <li key={message}>{message}</li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <div className="mt-6 flex flex-col items-center justify-center gap-2 sm:flex-row">
                        <Link
                            href={
                                result.mode === "card" && result.cardId
                                    ? `/cartoes/${result.cardId}?ano=${result.invoiceYear}&mes=${result.invoiceMonth}`
                                    : `/lancamentos?ano=${result.linkYear}&mes=${result.linkMonth}`
                            }
                            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-linear-to-r from-emerald-600 to-teal-600 px-5 text-sm font-bold text-white shadow-[0_12px_25px_-14px_rgba(5,150,105,0.9)] transition hover:brightness-105 active:scale-95 sm:w-auto"
                        >
                            {result.mode === "card" ? (
                                <CreditCard className="h-4 w-4" />
                            ) : (
                                <FileText className="h-4 w-4" />
                            )}
                            {result.mode === "card" ? "Ver fatura" : "Ver lançamentos"}
                        </Link>
                        <button
                            type="button"
                            onClick={() => {
                                setResult(null);
                                setError(null);
                            }}
                            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-95 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800 sm:w-auto"
                        >
                            <RotateCcw className="h-4 w-4" />
                            {result.mode === "card" ? "Importar outra fatura" : "Importar outro extrato"}
                        </button>
                    </div>
                </section>
            </div>
        );
    }

    return (
        <div className="space-y-5 sm:space-y-6">
            {/* Envio do arquivo */}
            <section className="animate-fade-up overflow-hidden rounded-3xl border border-gray-200/70 bg-white/90 shadow-[0_18px_45px_-28px_rgba(15,50,95,0.35)] backdrop-blur-sm dark:border-gray-800 dark:bg-gray-900/90">
                <div className="relative overflow-hidden p-5 sm:p-6">
                    <div
                        aria-hidden
                        className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-emerald-100/70 blur-2xl dark:bg-emerald-950/40"
                    />
                    <div className="relative flex flex-wrap items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-3">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-emerald-400 via-emerald-500 to-teal-600 text-white shadow-[0_12px_25px_-12px_rgba(5,150,105,0.75)]">
                                <Upload className="h-5 w-5" strokeWidth={2.2} />
                            </span>
                            <div className="min-w-0">
                                <h2 className="text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                                    {mode === "card"
                                        ? "Envie a fatura do cartão"
                                        : "Envie o extrato da conta"}
                                </h2>
                                <p className="mt-0.5 text-xs text-slate-500 dark:text-gray-400 sm:text-sm">
                                    Arquivo OFX, CSV ou TXT · até 5 MB. O arquivo é lido no seu navegador.
                                </p>
                            </div>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Só entra o que você confirmar
                        </span>
                    </div>

                    {/* Tipo de importação */}
                    <div className="relative mt-4 inline-flex w-full max-w-sm rounded-2xl border border-slate-200 bg-slate-50/80 p-1 dark:border-gray-800 dark:bg-gray-950/40">
                        <button
                            type="button"
                            onClick={() => handleModeChange("account")}
                            aria-pressed={mode === "account"}
                            className={`inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition active:scale-[0.98] sm:text-sm ${
                                mode === "account"
                                    ? "bg-white text-emerald-700 shadow-sm ring-1 ring-slate-900/5 dark:bg-gray-900 dark:text-emerald-400 dark:ring-white/10"
                                    : "text-slate-500 hover:text-slate-700 dark:text-gray-400 dark:hover:text-gray-200"
                            }`}
                        >
                            <Landmark className="h-4 w-4" />
                            Conta corrente
                        </button>
                        <button
                            type="button"
                            onClick={() => handleModeChange("card")}
                            aria-pressed={mode === "card"}
                            className={`inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition active:scale-[0.98] sm:text-sm ${
                                mode === "card"
                                    ? "bg-white text-emerald-700 shadow-sm ring-1 ring-slate-900/5 dark:bg-gray-900 dark:text-emerald-400 dark:ring-white/10"
                                    : "text-slate-500 hover:text-slate-700 dark:text-gray-400 dark:hover:text-gray-200"
                            }`}
                        >
                            <CreditCard className="h-4 w-4" />
                            Cartão de crédito
                        </button>
                    </div>

                    {/* Destino */}
                    {mode === "account" ? (
                        <div className="relative mt-5">
                            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400">
                                <Landmark className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                Conta de destino
                            </p>
                            {accounts.length === 0 ? (
                                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200/70 bg-amber-50 px-4 py-3 text-sm text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-400">
                                    <span>Cadastre uma conta antes de importar um extrato.</span>
                                    <Link href="/contas" className="font-bold underline underline-offset-2">
                                        Ir para Contas
                                    </Link>
                                </div>
                            ) : (
                                <div className="mt-2 flex gap-2 overflow-x-auto pb-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                                    {accounts.map((account) => {
                                        const selected = account.id === accountId;
                                        return (
                                            <button
                                                key={account.id}
                                                type="button"
                                                onClick={() => handleAccountChange(account.id)}
                                                aria-pressed={selected}
                                                className={`inline-flex min-h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-2 text-sm font-medium transition active:scale-95 ${
                                                    selected
                                                        ? "border-emerald-600 bg-emerald-600 text-white shadow-[0_8px_18px_-10px_rgba(5,150,105,0.85)]"
                                                        : "border-slate-200 bg-white text-slate-600 hover:border-emerald-200 hover:bg-emerald-50/50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:border-emerald-900 dark:hover:bg-gray-800"
                                                }`}
                                            >
                                                <BankMark name={account.name} type={account.type ?? undefined} size="xs" />
                                                {account.name}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                            {accounts.length > 1 && !accountId && (
                                <p className="mt-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                                    Escolha a conta acima para liberar o envio do arquivo.
                                </p>
                            )}
                        </div>
                    ) : (
                        <div className="relative mt-5">
                            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400">
                                <CreditCard className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                Cartão de destino
                            </p>
                            {cards.length === 0 ? (
                                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200/70 bg-amber-50 px-4 py-3 text-sm text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-400">
                                    <span>Cadastre um cartão antes de importar uma fatura.</span>
                                    <Link href="/cartoes" className="font-bold underline underline-offset-2">
                                        Ir para Cartões
                                    </Link>
                                </div>
                            ) : (
                                <div className="mt-2 flex gap-2 overflow-x-auto pb-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                                    {cards.map((card) => {
                                        const selected = card.id === cardId;
                                        return (
                                            <button
                                                key={card.id}
                                                type="button"
                                                onClick={() => handleCardChange(card.id)}
                                                aria-pressed={selected}
                                                className={`inline-flex min-h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-2 text-sm font-medium transition active:scale-95 ${
                                                    selected
                                                        ? "border-emerald-600 bg-emerald-600 text-white shadow-[0_8px_18px_-10px_rgba(5,150,105,0.85)]"
                                                        : "border-slate-200 bg-white text-slate-600 hover:border-emerald-200 hover:bg-emerald-50/50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:border-emerald-900 dark:hover:bg-gray-800"
                                                }`}
                                            >
                                                <CreditCard className="h-4 w-4" />
                                                {card.name}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                            {cards.length > 1 && !cardId && (
                                <p className="mt-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                                    Escolha o cartão acima para liberar o envio do arquivo.
                                </p>
                            )}

                            {selectedCard && invoiceParts && (
                                <div className="mt-4">
                                    <p className="flex flex-wrap items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400">
                                        <CalendarDays className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                        Fatura de destino
                                        <span className="font-medium normal-case tracking-normal text-slate-400 dark:text-gray-500">
                                            · mês de fechamento
                                        </span>
                                    </p>
                                    <div className="mt-2 flex items-center gap-2">
                                        <div className="flex min-w-0 flex-1 items-center justify-between rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm dark:border-gray-700 dark:bg-gray-900 sm:max-w-xs">
                                            <button
                                                type="button"
                                                onClick={() => handleInvoiceShift(-1)}
                                                aria-label="Fatura anterior"
                                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 active:scale-95 dark:text-gray-300 dark:hover:bg-gray-800"
                                            >
                                                <ChevronLeft className="h-4 w-4" />
                                            </button>
                                            <div className="min-w-0 px-2 text-center">
                                                <p className="truncate text-sm font-bold text-slate-800 dark:text-gray-100">
                                                    {monthLabel(invoiceParts.year, invoiceParts.month)}
                                                </p>
                                                <p className="text-[10.5px] text-slate-500 dark:text-gray-400">
                                                    Fecha em{" "}
                                                    {formatDateBR(
                                                        `${invoiceParts.year}-${pad2(invoiceParts.month)}-${pad2(selectedCard.closing_day)}`
                                                    )}
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => handleInvoiceShift(1)}
                                                aria-label="Próxima fatura"
                                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 active:scale-95 dark:text-gray-300 dark:hover:bg-gray-800"
                                            >
                                                <ChevronRight className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </div>
                                    <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-gray-400">
                                        Sugerimos o mês pelas datas do arquivo; ajuste se precisar. Todas as
                                        compras entram nesta fatura.
                                    </p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Dropzone */}
                    <label
                        htmlFor="statement-file"
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        className={`relative mt-4 flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition sm:py-10 ${
                            !canUpload
                                ? "cursor-not-allowed border-slate-200 bg-slate-50/60 opacity-70 dark:border-gray-800 dark:bg-gray-950/30"
                                : dragActive
                                  ? "cursor-copy border-emerald-500 bg-emerald-50/80 dark:border-emerald-500 dark:bg-emerald-950/30"
                                  : "cursor-pointer border-slate-300 bg-slate-50/60 hover:border-emerald-400 hover:bg-emerald-50/40 dark:border-gray-700 dark:bg-gray-950/30 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/20"
                        }`}
                    >
                        <input
                            id="statement-file"
                            type="file"
                            accept=".ofx,.csv,.txt,text/csv,text/plain,application/x-ofx"
                            className="sr-only"
                            disabled={!canUpload}
                            onChange={(event) => {
                                const file = event.target.files?.[0];
                                event.target.value = "";
                                void handleFile(file);
                            }}
                        />
                        <span
                            className={`flex h-12 w-12 items-center justify-center rounded-full transition ${
                                dragActive
                                    ? "bg-emerald-500 text-white"
                                    : "bg-white text-emerald-600 shadow-sm dark:bg-gray-900 dark:text-emerald-400"
                            }`}
                        >
                            {parseInfo ? <FileText className="h-6 w-6" /> : <Upload className="h-6 w-6" />}
                        </span>
                        {parseInfo ? (
                            <>
                                <p className="max-w-full break-all text-sm font-bold text-slate-800 dark:text-gray-100">
                                    {parseInfo.fileName}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-gray-400">
                                    {parseInfo.format.toUpperCase()} analisado · clique ou arraste outro arquivo para trocar
                                </p>
                            </>
                        ) : (
                            <>
                                <p className="text-sm font-semibold text-slate-700 dark:text-gray-200">
                                    <span className="text-emerald-700 underline-offset-2 dark:text-emerald-400">
                                        Escolha um arquivo
                                    </span>{" "}
                                    ou arraste até aqui
                                </p>
                                <p className="text-xs text-slate-500 dark:text-gray-400">
                                    OFX, CSV ou TXT · máximo 5 MB
                                </p>
                            </>
                        )}
                    </label>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs text-slate-500 dark:text-gray-400">
                            No app do banco, procure{" "}
                            <span className="font-semibold text-slate-600 dark:text-gray-300">
                                {mode === "card"
                                    ? "Exportar fatura → OFX ou CSV"
                                    : "Exportar extrato → OFX ou CSV"}
                            </span>
                            .
                        </p>
                        <button
                            type="button"
                            onClick={() => setPasteOpen((open) => !open)}
                            aria-expanded={pasteOpen}
                            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
                        >
                            <ClipboardPaste className="h-3.5 w-3.5" />
                            {pasteOpen
                                ? "Fechar"
                                : mode === "card"
                                  ? "Colar texto da fatura"
                                  : "Colar texto do extrato"}
                        </button>
                    </div>

                    {pasteOpen && (
                        <div className="mt-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-3 dark:border-gray-800 dark:bg-gray-950/40">
                            <label
                                htmlFor="statement-text"
                                className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400"
                            >
                                Conteúdo OFX ou CSV
                            </label>
                            <textarea
                                id="statement-text"
                                value={pasteText}
                                onChange={(event) => setPasteText(event.target.value)}
                                rows={5}
                                placeholder={
                                    mode === "card"
                                        ? "Cole aqui o conteúdo do arquivo da fatura..."
                                        : "Cole aqui o conteúdo do arquivo de extrato..."
                                }
                                className="mt-1.5 w-full resize-y rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 font-mono text-xs outline-none transition placeholder:text-gray-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 dark:border-gray-700 dark:bg-gray-950"
                            />
                            <button
                                type="button"
                                onClick={handlePasteAnalyze}
                                disabled={!canUpload || pasteText.trim() === ""}
                                className="mt-2 inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-emerald-600 px-4 text-xs font-bold text-white transition hover:bg-emerald-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <ListChecks className="h-3.5 w-3.5" />
                                Analisar texto
                            </button>
                        </div>
                    )}
                </div>
            </section>

            {error && (
                <div role="alert" className={ALERT}>
                    <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                    <p>{error}</p>
                </div>
            )}

            {rows.length === 0 && (
                <section className="grid gap-3 sm:grid-cols-3">
                    {(mode === "card"
                        ? [
                              {
                                  icon: FileUp,
                                  title: "1. Envie a fatura",
                                  text: "Exporte OFX ou CSV no app do banco e escolha o cartão e a fatura de destino.",
                              },
                              {
                                  icon: ListChecks,
                                  title: "2. Revise a prévia",
                                  text: "Compras categorizadas, parcelas detectadas e duplicados sinalizados antes de confirmar.",
                              },
                              {
                                  icon: Repeat,
                                  title: "3. Importe e acompanhe",
                                  text: "As compras entram na fatura escolhida. Cobranças recorrentes podem virar contas fixas.",
                              },
                          ]
                        : [
                              {
                                  icon: FileUp,
                                  title: "1. Envie o extrato",
                                  text: "Exporte OFX ou CSV no app do banco e escolha a conta de destino.",
                              },
                              {
                                  icon: ListChecks,
                                  title: "2. Revise a prévia",
                                  text: "Categorias sugeridas, duplicados sinalizados e nada entra sem você confirmar.",
                              },
                              {
                                  icon: Repeat,
                                  title: "3. Importe e acompanhe",
                                  text: "Tudo entra como pago. Cobranças recorrentes podem virar contas fixas.",
                              },
                          ]
                    ).map((step) => {
                        const Icon = step.icon;
                        return (
                            <div
                                key={step.title}
                                className="animate-fade-up rounded-3xl border border-gray-200/70 bg-white/80 p-4 shadow-sm backdrop-blur-sm dark:border-gray-800 dark:bg-gray-900/80 sm:p-5"
                            >
                                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                                    <Icon className="h-5 w-5" />
                                </span>
                                <p className="mt-3 text-sm font-bold text-slate-800 dark:text-gray-100">{step.title}</p>
                                <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-gray-400">{step.text}</p>
                            </div>
                        );
                    })}
                </section>
            )}

            {parseInfo && rows.length > 0 && (
                <>
                    {/* Resumo do extrato */}
                    <section className="animate-fade-up rounded-3xl border border-gray-200/70 bg-white/90 p-5 shadow-[0_18px_45px_-28px_rgba(15,50,95,0.35)] backdrop-blur-sm dark:border-gray-800 dark:bg-gray-900/90 sm:p-6">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="flex min-w-0 items-start gap-3">
                                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-emerald-400 to-teal-600 text-white shadow-[0_12px_25px_-12px_rgba(5,150,105,0.75)]">
                                    {mode === "card" ? (
                                        <CreditCard className="h-5 w-5" />
                                    ) : (
                                        <FileText className="h-5 w-5" />
                                    )}
                                </span>
                                <div className="min-w-0">
                                    <h2 className="text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                                        {mode === "card"
                                            ? "Fatura pronta para revisar"
                                            : "Extrato pronto para revisar"}
                                    </h2>
                                    <p className="mt-0.5 break-words text-xs text-slate-500 dark:text-gray-400">
                                        {parseInfo.fileName} · {parseInfo.format.toUpperCase()} ·{" "}
                                        {periodStart && periodEnd
                                            ? `${formatDateBR(periodStart)} a ${formatDateBR(periodEnd)}`
                                            : "período não identificado"}{" "}
                                        · {rowCount} lançamento{rowCount === 1 ? "" : "s"}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={clearStatement}
                                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 active:scale-95 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
                            >
                                <X className="h-3.5 w-3.5" />
                                Descartar
                            </button>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
                            {mode === "card" ? (
                                <>
                                    <div className="rounded-2xl border border-rose-100 bg-rose-50/60 px-3.5 py-3 dark:border-rose-950/60 dark:bg-rose-950/25">
                                        <p className="text-[10.5px] font-semibold uppercase tracking-wide text-rose-600/80 dark:text-rose-400/80">
                                            Total da fatura
                                        </p>
                                        <p className="mt-1 text-base font-bold tabular-nums text-rose-500 dark:text-rose-400 sm:text-lg">
                                            −{formatBRL(fileTotals.expense / 100)}
                                        </p>
                                    </div>
                                    <div className="rounded-2xl border border-violet-100 bg-violet-50/60 px-3.5 py-3 dark:border-violet-950/60 dark:bg-violet-950/25">
                                        <p className="text-[10.5px] font-semibold uppercase tracking-wide text-violet-600/80 dark:text-violet-400/80">
                                            Parceladas
                                        </p>
                                        <p className="mt-1 text-base font-bold tabular-nums text-violet-600 dark:text-violet-400 sm:text-lg">
                                            {installmentCount}
                                        </p>
                                    </div>
                                    <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 px-3.5 py-3 dark:border-emerald-950/60 dark:bg-emerald-950/25">
                                        <p className="text-[10.5px] font-semibold uppercase tracking-wide text-emerald-700/80 dark:text-emerald-400/80">
                                            Novas
                                        </p>
                                        <p className="mt-1 text-base font-bold tabular-nums text-emerald-600 dark:text-emerald-400 sm:text-lg">
                                            {newCount}
                                        </p>
                                    </div>
                                    <div className="rounded-2xl border border-amber-100 bg-amber-50/60 px-3.5 py-3 dark:border-amber-950/60 dark:bg-amber-950/25">
                                        <p className="text-[10.5px] font-semibold uppercase tracking-wide text-amber-600/80 dark:text-amber-400/80">
                                            Duplicadas
                                        </p>
                                        <p className="mt-1 text-base font-bold tabular-nums text-amber-600 dark:text-amber-400 sm:text-lg">
                                            {duplicateCount}
                                        </p>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 px-3.5 py-3 dark:border-emerald-950/60 dark:bg-emerald-950/25">
                                        <p className="text-[10.5px] font-semibold uppercase tracking-wide text-emerald-700/80 dark:text-emerald-400/80">
                                            Entradas
                                        </p>
                                        <p className="mt-1 text-base font-bold tabular-nums text-emerald-600 dark:text-emerald-400 sm:text-lg">
                                            +{formatBRL(fileTotals.income / 100)}
                                        </p>
                                    </div>
                                    <div className="rounded-2xl border border-rose-100 bg-rose-50/60 px-3.5 py-3 dark:border-rose-950/60 dark:bg-rose-950/25">
                                        <p className="text-[10.5px] font-semibold uppercase tracking-wide text-rose-600/80 dark:text-rose-400/80">
                                            Saídas
                                        </p>
                                        <p className="mt-1 text-base font-bold tabular-nums text-rose-500 dark:text-rose-400 sm:text-lg">
                                            −{formatBRL(fileTotals.expense / 100)}
                                        </p>
                                    </div>
                                    <div className="rounded-2xl border border-slate-100 bg-slate-50/80 px-3.5 py-3 dark:border-gray-800 dark:bg-gray-950/40">
                                        <p className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400">
                                            Resultado
                                        </p>
                                        <p
                                            className={`mt-1 text-base font-bold tabular-nums sm:text-lg ${
                                                fileTotals.income - fileTotals.expense < 0
                                                    ? "text-rose-500 dark:text-rose-400"
                                                    : "text-slate-800 dark:text-gray-100"
                                            }`}
                                        >
                                            {formatBRL((fileTotals.income - fileTotals.expense) / 100)}
                                        </p>
                                    </div>
                                    <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 px-3.5 py-3 dark:border-indigo-950/60 dark:bg-indigo-950/25">
                                        <p className="text-[10.5px] font-semibold uppercase tracking-wide text-indigo-600/80 dark:text-indigo-400/80">
                                            Novos
                                        </p>
                                        <p className="mt-1 text-base font-bold tabular-nums text-indigo-600 dark:text-indigo-400 sm:text-lg">
                                            {newCount}
                                        </p>
                                    </div>
                                </>
                            )}
                        </div>

                        {parseInfo.warnings.length > 0 && (
                            <div className="mt-3 flex items-start gap-2 rounded-2xl border border-amber-200/70 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-400">
                                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                <div className="space-y-0.5">
                                    {parseInfo.warnings.map((warning) => (
                                        <p key={warning}>{warning}</p>
                                    ))}
                                </div>
                            </div>
                        )}
                    </section>

                    {/* Possíveis contas fixas */}
                    {recurringChoices.length > 0 && (
                        <section className="animate-fade-up rounded-3xl border border-indigo-100 bg-linear-to-br from-indigo-50/80 via-white to-white p-5 shadow-[0_18px_45px_-28px_rgba(49,46,129,0.35)] dark:border-indigo-950/60 dark:from-indigo-950/25 dark:via-gray-900 dark:to-gray-900 sm:p-6">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="flex min-w-0 items-start gap-3">
                                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-indigo-500 to-violet-600 text-white shadow-[0_12px_25px_-12px_rgba(79,70,229,0.75)]">
                                        <Repeat className="h-5 w-5" />
                                    </span>
                                    <div className="min-w-0">
                                        <h2 className="text-base font-bold text-slate-900 dark:text-white">
                                            Possíveis contas fixas detectadas
                                        </h2>
                                        <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-gray-400 sm:text-sm">
                                            Mesmo valor em meses seguidos. Se quiser, criamos como conta fixa a partir de{" "}
                                            {nextMonthLabel}, vinculada a{" "}
                                            {mode === "card" ? "este cartão" : "esta conta"}.
                                        </p>
                                    </div>
                                </div>
                                <span className="shrink-0 rounded-full bg-indigo-100 px-3 py-1.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                                    {recurringChoices.length} encontrada{recurringChoices.length === 1 ? "" : "s"}
                                </span>
                            </div>

                            <ul className="mt-4 space-y-2">
                                {recurringChoices.map((candidate) => {
                                    const recCategories = categories.filter((c) => c.type === candidate.type);
                                    return (
                                        <li
                                            key={candidate.key}
                                            className={`flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border px-3.5 py-3 transition ${
                                                candidate.include
                                                    ? "border-indigo-200 bg-white/90 dark:border-indigo-900/60 dark:bg-gray-900/80"
                                                    : "border-slate-200/70 bg-white/50 opacity-70 dark:border-gray-800 dark:bg-gray-900/40"
                                            }`}
                                        >
                                            <SelectionBox
                                                checked={candidate.include}
                                                onClick={() => toggleRecurring(candidate.key)}
                                                label={`Criar conta fixa ${candidate.description}`}
                                            />
                                            <div className="min-w-0 flex-1 basis-40">
                                                <p className="truncate text-sm font-semibold text-slate-800 dark:text-gray-100">
                                                    {candidate.description}
                                                </p>
                                                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-gray-400">
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10.5px] font-semibold leading-none text-slate-600 dark:bg-gray-800 dark:text-gray-300">
                                                        <CalendarDays className="h-3 w-3" />
                                                        {candidate.clamped ? "Todo dia 28" : `Todo dia ${candidate.dayOfMonth}`}
                                                    </span>
                                                    <span>{candidate.occurrences} cobranças detectadas</span>
                                                    {candidate.clamped && (
                                                        <span className="text-amber-600 dark:text-amber-400">
                                                            dia {candidate.dayOfMonth} ajustado para 28
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="flex shrink-0 flex-wrap items-center gap-2">
                                                <select
                                                    value={candidate.categoryId}
                                                    onChange={(e) => changeRecurringCategory(candidate.key, e.target.value)}
                                                    aria-label={`Categoria da conta fixa ${candidate.description}`}
                                                    className="h-9 max-w-40 rounded-full border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-200"
                                                >
                                                    <option value="">Sem categoria</option>
                                                    {recCategories.map((c) => (
                                                        <option key={c.id} value={c.id}>
                                                            {c.name}
                                                        </option>
                                                    ))}
                                                </select>
                                                <span
                                                    className={`w-24 shrink-0 text-right text-sm font-bold tabular-nums ${
                                                        candidate.type === "income"
                                                            ? "text-emerald-600 dark:text-emerald-400"
                                                            : "text-rose-500 dark:text-rose-400"
                                                    }`}
                                                >
                                                    {candidate.type === "income" ? "+" : "−"}
                                                    {formatBRL(candidate.cents / 100)}
                                                </span>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                            <p className="mt-3 text-[11px] leading-relaxed text-slate-500 dark:text-gray-400">
                                A conta fixa começa no próximo mês para não duplicar o que já está sendo importado.
                                Você pode pausar ou excluir depois em A pagar → Contas fixas.
                            </p>
                        </section>
                    )}

                    {/* Lista para revisão */}
                    <section className="animate-fade-up">
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
                            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-gray-200">
                                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                                    <ListChecks className="h-3.5 w-3.5" />
                                </span>
                                Revise e categorize
                                <span className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-semibold text-slate-500 ring-1 ring-slate-900/5 dark:bg-gray-900 dark:text-gray-400 dark:ring-white/10">
                                    {rowCount}
                                </span>
                            </h2>
                            <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => markVisible(true)}
                                    className="rounded-full px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
                                >
                                    Selecionar todos
                                </button>
                                <button
                                    type="button"
                                    onClick={() => markVisible(false)}
                                    className="rounded-full px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 dark:text-gray-400 dark:hover:bg-gray-800"
                                >
                                    Limpar seleção
                                </button>
                            </div>
                        </div>

                        <div className="mb-3 flex flex-wrap gap-1.5 px-1">
                            {(
                                [
                                    { value: "all", label: "Todos", count: rowCount },
                                    { value: "new", label: "Novos", count: newCount },
                                    { value: "dup", label: "Duplicados", count: duplicateCount },
                                ] as { value: RowFilter; label: string; count: number }[]
                            ).map((tab) => {
                                const active = filter === tab.value;
                                return (
                                    <button
                                        key={tab.value}
                                        type="button"
                                        onClick={() => setFilter(tab.value)}
                                        aria-pressed={active}
                                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
                                            active
                                                ? "border-emerald-600 bg-emerald-600 text-white shadow-[0_8px_18px_-10px_rgba(5,150,105,0.85)]"
                                                : "border-slate-200 bg-white/80 text-slate-600 hover:border-emerald-200 hover:bg-emerald-50/50 dark:border-gray-700 dark:bg-gray-900/80 dark:text-gray-300 dark:hover:border-emerald-900 dark:hover:bg-gray-800"
                                        }`}
                                    >
                                        {tab.label}
                                        <span
                                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                                                active
                                                    ? "bg-white/20 text-white"
                                                    : "bg-slate-100 text-slate-500 dark:bg-gray-800 dark:text-gray-400"
                                            }`}
                                        >
                                            {tab.count}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        {visibleRows.length === 0 ? (
                            <div className="rounded-3xl border border-dashed border-gray-300 bg-white/60 p-8 text-center text-sm text-slate-500 dark:border-gray-700 dark:bg-gray-900/50 dark:text-gray-400">
                                {filter === "dup"
                                    ? "Nenhum possível duplicado encontrado."
                                    : filter === "new"
                                      ? `Todos os lançamentos do arquivo já parecem existir n${mode === "card" ? "a fatura" : "a conta"}.`
                                      : "Nenhum lançamento para mostrar."}
                            </div>
                        ) : (
                            <ul className={LIST}>
                                {visibleRows.map((row) => (
                                    <PreviewRowItem
                                        key={row.localId}
                                        row={row}
                                        mode={mode}
                                        duplicate={duplicates.get(row.localId)}
                                        categories={categories}
                                        onToggle={toggleRow}
                                        onCategoryChange={changeRowCategory}
                                    />
                                ))}
                            </ul>
                        )}
                    </section>

                    {/* Barra de ação */}
                    <div className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 rounded-2xl border border-slate-200/80 bg-white/95 p-2.5 shadow-[0_18px_40px_-22px_rgba(15,50,95,0.55)] backdrop-blur-xl dark:border-gray-800 dark:bg-gray-900/95 md:bottom-6">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0 flex-1 basis-44 px-1">
                                <p className="text-sm font-bold text-slate-800 dark:text-gray-100">
                                    {selectedCount} de {rowCount} selecionado{selectedCount === 1 ? "" : "s"}
                                </p>
                                <p className="mt-0.5 text-xs text-slate-500 dark:text-gray-400">
                                    {mode === "card" ? (
                                        <>
                                            Total selecionado{" "}
                                            <span className="font-semibold tabular-nums text-rose-500 dark:text-rose-400">
                                                {formatBRL(selectedTotals.expense / 100)}
                                            </span>
                                        </>
                                    ) : (
                                        <>
                                            Entradas{" "}
                                            <span className="font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                                                {formatBRL(selectedTotals.income / 100)}
                                            </span>{" "}
                                            · Saídas{" "}
                                            <span className="font-semibold tabular-nums text-rose-500 dark:text-rose-400">
                                                {formatBRL(selectedTotals.expense / 100)}
                                            </span>
                                        </>
                                    )}
                                    {selectedRecurring.length > 0 && (
                                        <>
                                            {" "}
                                            · {selectedRecurring.length} conta{selectedRecurring.length === 1 ? "" : "s"} fixa
                                            {selectedRecurring.length === 1 ? "" : "s"}
                                        </>
                                    )}
                                </p>
                            </div>
                            <div className="flex w-full items-center gap-1.5 sm:w-auto">
                                <button
                                    type="button"
                                    onClick={clearStatement}
                                    aria-label="Descartar importação"
                                    title="Descartar importação"
                                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-gray-800"
                                    disabled={pendingImport}
                                >
                                    <X className="h-4 w-4" />
                                </button>
                                <button
                                    type="button"
                                    onClick={handleImport}
                                    disabled={selectedCount === 0 || pendingImport || !canUpload}
                                    className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-linear-to-r from-emerald-600 to-teal-600 px-4 text-xs font-bold text-white shadow-[0_12px_25px_-14px_rgba(5,150,105,0.9)] transition hover:brightness-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none sm:px-5"
                                >
                                    {pendingImport ? (
                                        <LoaderCircle className="h-4 w-4 animate-spin" />
                                    ) : (
                                        <Upload className="h-4 w-4" />
                                    )}
                                    {pendingImport
                                        ? "Importando..."
                                        : `Importar ${selectedCount} lançamento${selectedCount === 1 ? "" : "s"}`}
                                </button>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
