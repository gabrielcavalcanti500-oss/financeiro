"use client";

import { useActionState, useState, type ReactNode } from "react";
import Link from "next/link";
import {
    ArrowDownRight,
    ArrowLeftRight,
    ArrowUpRight,
    CalendarDays,
    Check,
    ChevronDown,
    Landmark,
    StickyNote,
    Tag,
    type LucideIcon,
} from "@/components/ui/icons";
import type { ActionState } from "@/app/(dashboard)/lancamentos/actions";
import { categoryIcon } from "@/lib/finance/category-icons";
import { addDaysISO } from "@/lib/finance/dates";
import { PAYMENT_METHOD_LABELS } from "@/lib/finance/labels";
import { parseMoney } from "@/lib/finance/money";
import { inputClass, labelClass, panelClass } from "@/lib/ui/form-styles";

type EditType = "expense" | "income" | "transfer";

type Account = { id: string; name: string };
type Category = { id: string; name: string; type: "income" | "expense"; color: string };

export type EditInitial = {
    type: EditType;
    description: string;
    amount: string; // já formatado para digitação, ex.: "45,90"
    date: string; // YYYY-MM-DD
    accountId: string;
    transferAccountId: string;
    categoryId: string;
    paymentMethod: string;
    notes: string;
    paid: boolean;
};

type Props = {
    accounts: Account[];
    categories: Category[];
    today: string;
    action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
    initial: EditInitial;
    cancelHref: string;
};

const initialState: ActionState = {};

const TYPES: Record<
    EditType,
    { label: string; icon: LucideIcon; tab: string; amountCard: string; amount: string }
> = {
    expense: {
        label: "Despesa",
        icon: ArrowDownRight,
        tab: "bg-linear-to-br from-rose-500 to-rose-600 text-white shadow-[0_10px_20px_-10px_rgba(244,63,94,0.65)]",
        amountCard:
            "border-rose-100 bg-linear-to-br from-rose-50 via-white to-white dark:border-rose-950/50 dark:from-rose-950/25 dark:via-gray-900 dark:to-gray-900",
        amount: "text-rose-600 dark:text-rose-400",
    },
    income: {
        label: "Receita",
        icon: ArrowUpRight,
        tab: "bg-linear-to-br from-emerald-400 to-emerald-600 text-white shadow-[0_10px_20px_-10px_rgba(16,196,124,0.65)]",
        amountCard:
            "border-emerald-100 bg-linear-to-br from-emerald-50 via-white to-white dark:border-emerald-950/50 dark:from-emerald-950/25 dark:via-gray-900 dark:to-gray-900",
        amount: "text-emerald-600 dark:text-emerald-400",
    },
    transfer: {
        label: "Transferência",
        icon: ArrowLeftRight,
        tab: "bg-linear-to-br from-slate-700 to-navy-950 text-white shadow-[0_10px_20px_-10px_rgba(15,23,42,0.6)]",
        amountCard:
            "border-slate-200 bg-linear-to-br from-slate-50 via-white to-white dark:border-white/10 dark:from-white/[0.06] dark:via-gray-900 dark:to-gray-900",
        amount: "text-slate-800 dark:text-gray-100",
    },
};

const TAB_ORDER: EditType[] = ["expense", "income", "transfer"];
const SCROLL_ROW = "flex gap-2 overflow-x-auto pb-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

function Chip({
    selected,
    onClick,
    children,
}: {
    selected: boolean;
    onClick: () => void;
    children: ReactNode;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={selected}
            className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-2 text-sm font-medium transition active:scale-95 ${selected
                ? "border-brand-600 bg-brand-600 text-white shadow-[0_8px_18px_-10px_rgba(11,134,212,0.85)]"
                : "border-brand-950/[0.08] bg-white text-slate-600 hover:border-brand-300 hover:bg-brand-50/50 dark:border-white/10 dark:bg-white/[0.04] dark:text-gray-300 dark:hover:border-brand-700 dark:hover:bg-white/[0.06]"
                }`}
        >
            {children}
        </button>
    );
}

function Section({
    label,
    icon: Icon,
    children,
}: {
    label: string;
    icon?: LucideIcon;
    children: ReactNode;
}) {
    return (
        <section className="mt-5 min-w-0">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400">
                {Icon && <Icon className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />}
                {label}
            </p>
            {children}
        </section>
    );
}

export function EditLaunchForm({ accounts, categories, today, action, initial, cancelHref }: Props) {
    const [state, formAction, pending] = useActionState(action, initialState);

    const [type, setType] = useState<EditType>(initial.type);
    const [amountText, setAmountText] = useState(initial.amount);
    const [date, setDate] = useState(initial.date);
    const [accountId, setAccountId] = useState(initial.accountId);
    const [toAccountId, setToAccountId] = useState(initial.transferAccountId);
    const [categoryId, setCategoryId] = useState(initial.categoryId);
    const [paid, setPaid] = useState(initial.paid);

    const style = TYPES[type];
    const isTransfer = type === "transfer";

    const parsed = parseMoney(amountText);
    const cents = parsed ? Math.round(Number(parsed) * 100) : 0;

    const categoryList = categories.filter((c) => c.type === (type === "income" ? "income" : "expense"));
    const selectedCategory = categoryList.find((c) => c.id === categoryId);
    const fallbackDescription = selectedCategory?.name ?? style.label;

    const canSave =
        cents > 0 && accountId !== "" && (!isTransfer || (toAccountId !== "" && toAccountId !== accountId));

    const yesterday = addDaysISO(today, -1);

    function changeType(next: EditType) {
        setType(next);
        setCategoryId(""); // categorias de despesa e receita são listas diferentes
    }

    function handleAction(formData: FormData) {
        if (!String(formData.get("description") ?? "").trim()) {
            formData.set("description", fallbackDescription);
        }
        formAction(formData);
    }

    return (
        <form action={handleAction} className="mx-auto w-full max-w-xl">
            <input type="hidden" name="type" value={type} />
            <input type="hidden" name="date" value={date} />
            <input type="hidden" name="account_id" value={accountId} />
            {isTransfer && <input type="hidden" name="transfer_account_id" value={toAccountId} />}
            {!isTransfer && <input type="hidden" name="category_id" value={categoryId} />}

            <div className={`${panelClass} min-w-0`}>
                {/* Tipo */}
                <div className="grid grid-cols-3 gap-1 rounded-2xl border border-brand-950/[0.04] bg-slate-100/80 p-1.5 dark:border-white/[0.05] dark:bg-white/[0.04]">
                    {TAB_ORDER.map((value) => {
                        const opt = TYPES[value];
                        const Icon = opt.icon;
                        const active = type === value;
                        return (
                            <button
                                key={value}
                                type="button"
                                onClick={() => changeType(value)}
                                aria-pressed={active}
                                className={`flex flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[10.5px] font-semibold leading-tight tracking-tight transition-all active:scale-[0.98] sm:flex-row sm:gap-1.5 sm:px-2 sm:py-2.5 sm:text-xs ${active
                                    ? opt.tab
                                    : "text-slate-500 hover:bg-white/70 hover:text-brand-700 dark:text-gray-400 dark:hover:bg-white/[0.06] dark:hover:text-brand-300"
                                    }`}
                            >
                                <Icon className="h-4 w-4 shrink-0" strokeWidth={2.3} />
                                <span className="max-w-full truncate">{opt.label}</span>
                            </button>
                        );
                    })}
                </div>

                {/* Valor */}
                <div className={`relative mt-4 overflow-hidden rounded-2xl border px-4 py-5 text-center sm:px-6 sm:py-6 ${style.amountCard}`}>
                    <div
                        aria-hidden
                        className="pointer-events-none absolute -right-12 -top-16 h-40 w-40 rounded-full bg-white/60 blur-2xl dark:bg-white/5"
                    />
                    <p className="relative text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400">
                        Valor
                    </p>
                    <div className="relative mt-1.5 flex items-baseline justify-center gap-2">
                        <span className="text-xl font-semibold text-slate-400 dark:text-gray-500">R$</span>
                        <input
                            name="amount"
                            value={amountText}
                            onChange={(e) => setAmountText(e.target.value.replace(/[^0-9.,]/g, ""))}
                            inputMode="decimal"
                            placeholder="0,00"
                            aria-label="Valor"
                            className={`w-full max-w-[13rem] bg-transparent text-center text-4xl! font-extrabold tracking-tight outline-none placeholder:text-slate-300 dark:placeholder:text-gray-600 sm:text-5xl! ${style.amount}`}
                        />
                    </div>
                </div>

                {/* Descrição */}
                <div className="mt-4">
                    <label htmlFor="edit-description" className="sr-only">
                        Descrição
                    </label>
                    <input
                        id="edit-description"
                        name="description"
                        maxLength={100}
                        defaultValue={initial.description}
                        placeholder={`Descrição (opcional, padrão: ${fallbackDescription})`}
                        className={`${inputClass} mt-0 py-3`}
                    />
                </div>

                {/* Data */}
                <Section label="Data" icon={CalendarDays}>
                    <div className="flex flex-wrap items-center gap-2">
                        <Chip selected={date === today} onClick={() => setDate(today)}>
                            Hoje
                        </Chip>
                        <Chip selected={date === yesterday} onClick={() => setDate(yesterday)}>
                            Ontem
                        </Chip>
                        <input
                            type="date"
                            value={date}
                            onChange={(e) => e.target.value && setDate(e.target.value)}
                            aria-label="Outra data"
                            className="min-h-10 rounded-full border border-brand-950/[0.08] bg-white px-3.5 py-2 text-sm text-slate-700 shadow-sm outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 dark:border-white/10 dark:bg-white/[0.04] dark:text-gray-200"
                        />
                    </div>
                </Section>

                {/* Conta */}
                <Section
                    label={isTransfer ? "De" : type === "income" ? "Recebe em" : "Paga com"}
                    icon={Landmark}
                >
                    <div className={SCROLL_ROW}>
                        {accounts.map((a) => (
                            <Chip key={a.id} selected={a.id === accountId} onClick={() => setAccountId(a.id)}>
                                {a.name}
                            </Chip>
                        ))}
                    </div>
                </Section>

                {isTransfer && (
                    <Section label="Para" icon={Landmark}>
                        <div className={SCROLL_ROW}>
                            {accounts.map((a) => (
                                <Chip key={a.id} selected={a.id === toAccountId} onClick={() => setToAccountId(a.id)}>
                                    {a.name}
                                </Chip>
                            ))}
                        </div>
                        {toAccountId !== "" && toAccountId === accountId && (
                            <p className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400">
                                A conta de destino deve ser diferente da origem.
                            </p>
                        )}
                    </Section>
                )}

                {/* Categoria */}
                {!isTransfer && (
                    <Section label="Categoria" icon={Tag}>
                        {categoryList.length === 0 ? (
                            <p className="text-sm text-slate-500 dark:text-gray-400">Nenhuma categoria.</p>
                        ) : (
                            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                                {categoryList.map((c) => {
                                    const Icon = categoryIcon(c.name);
                                    const selected = c.id === categoryId;
                                    return (
                                        <button
                                            key={c.id}
                                            type="button"
                                            onClick={() => setCategoryId(selected ? "" : c.id)}
                                            aria-pressed={selected}
                                            className={`relative flex min-w-0 flex-col items-center gap-1.5 rounded-2xl border p-2.5 text-center text-[11px] font-medium transition active:scale-95 sm:p-3 sm:text-xs ${selected
                                                ? "border-brand-500 bg-brand-50/80 shadow-[0_10px_22px_-16px_rgba(11,134,212,0.7)] dark:border-brand-400/70 dark:bg-brand-950/35"
                                                : "border-brand-950/[0.07] bg-white hover:border-brand-200 hover:bg-brand-50/30 dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-brand-800 dark:hover:bg-white/[0.06]"
                                                }`}
                                        >
                                            {selected && (
                                                <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-brand-500 text-white shadow-sm">
                                                    <Check className="h-2.5 w-2.5" strokeWidth={3.5} />
                                                </span>
                                            )}
                                            <span
                                                className="flex h-10 w-10 items-center justify-center rounded-full"
                                                style={{ backgroundColor: `${c.color}22`, color: c.color }}
                                            >
                                                <Icon className="h-5 w-5" />
                                            </span>
                                            <span className="w-full truncate">{c.name}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </Section>
                )}

                {/* Mais detalhes */}
                <details
                    open={Boolean(initial.notes || initial.paymentMethod)}
                    className="group mt-5 rounded-2xl border border-brand-950/[0.06] bg-slate-50/60 dark:border-white/[0.07] dark:bg-white/[0.03]"
                >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-slate-600 transition hover:text-brand-700 dark:text-gray-300 dark:hover:text-brand-300 [&::-webkit-details-marker]:hidden">
                        <span className="flex items-center gap-2">
                            <StickyNote className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                            Mais detalhes
                        </span>
                        <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition group-open:rotate-180" />
                    </summary>
                    <div className="space-y-3.5 border-t border-brand-950/[0.06] px-4 pb-4 pt-4 dark:border-white/[0.06]">
                        <div>
                            <label htmlFor="edit-payment" className={labelClass}>
                                Forma de pagamento
                            </label>
                            <select
                                id="edit-payment"
                                name="payment_method"
                                defaultValue={initial.paymentMethod}
                                className={inputClass}
                            >
                                <option value="">Não informar</option>
                                {Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => (
                                    <option key={value} value={value}>
                                        {label}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="edit-notes" className={labelClass}>
                                Observações
                            </label>
                            <input
                                id="edit-notes"
                                name="notes"
                                maxLength={500}
                                defaultValue={initial.notes}
                                placeholder="Opcional"
                                className={inputClass}
                            />
                        </div>
                    </div>
                </details>

                <label className="mt-4 flex items-center gap-2 px-1 text-sm text-slate-600 dark:text-gray-300">
                    <input
                        type="checkbox"
                        name="paid"
                        checked={paid}
                        onChange={(e) => setPaid(e.target.checked)}
                        className="h-4 w-4 accent-brand-600"
                    />
                    Já foi {type === "income" ? "recebido" : isTransfer ? "realizado" : "pago"}
                </label>

                {state.error && (
                    <p className="mt-4 rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
                        {state.error}
                    </p>
                )}

                {/* Barra de salvar (gruda no rodapé durante a rolagem) */}
                <div className="sticky bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 mt-5 flex gap-2 rounded-[1.35rem] border border-brand-950/[0.06] bg-white/90 p-2 shadow-[0_18px_40px_-22px_rgba(15,50,95,0.5)] backdrop-blur-xl dark:border-white/10 dark:bg-gray-900/90">
                    <button
                        type="submit"
                        disabled={!canSave || pending}
                        className="flex min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-brand-600 to-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-[0_14px_28px_-14px_rgba(11,134,212,0.9)] transition hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:brightness-100"
                    >
                        {pending ? "Salvando..." : "Salvar alterações"}
                    </button>
                    <Link
                        href={cancelHref}
                        className="shrink-0 rounded-xl border border-brand-950/[0.08] bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-brand-50/50 active:scale-[0.99] dark:border-white/10 dark:bg-white/[0.04] dark:text-gray-200 dark:hover:bg-white/[0.08]"
                    >
                        Cancelar
                    </Link>
                </div>
            </div>
        </form>
    );
}
