"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import type { ActionState } from "@/app/(dashboard)/lancamentos/actions";
import { categoryIcon } from "@/lib/finance/category-icons";
import { addDaysISO } from "@/lib/finance/dates";
import { PAYMENT_METHOD_LABELS } from "@/lib/finance/labels";
import { parseMoney } from "@/lib/finance/money";
import { inputClass } from "@/lib/ui/form-styles";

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

const TYPES: Record<EditType, { label: string; tab: string; soft: string; amount: string; save: string }> = {
    expense: {
        label: "Despesa",
        tab: "bg-red-600 text-white",
        soft: "bg-red-50 dark:bg-red-950/30",
        amount: "text-red-600 dark:text-red-400",
        save: "bg-red-600 hover:bg-red-700",
    },
    income: {
        label: "Receita",
        tab: "bg-green-600 text-white",
        soft: "bg-green-50 dark:bg-green-950/30",
        amount: "text-green-700 dark:text-green-400",
        save: "bg-green-600 hover:bg-green-700",
    },
    transfer: {
        label: "Transferência",
        tab: "bg-gray-800 text-white dark:bg-gray-200 dark:text-gray-900",
        soft: "bg-gray-100 dark:bg-gray-800/60",
        amount: "text-gray-700 dark:text-gray-200",
        save: "bg-gray-800 hover:bg-gray-900 dark:bg-gray-200 dark:text-gray-900 dark:hover:bg-white",
    },
};

const TAB_ORDER: EditType[] = ["expense", "income", "transfer"];

function Chip({
    selected,
    onClick,
    children,
}: {
    selected: boolean;
    onClick: () => void;
    children: React.ReactNode;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={selected}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition active:scale-95 ${selected
                ? "border-green-600 bg-green-600 text-white"
                : "border-gray-200 bg-white text-gray-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
                }`}
        >
            {children}
        </button>
    );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div className="mt-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</p>
            <div className="mt-2">{children}</div>
        </div>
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
        setCategoryId(""); // categorias de despesa e de receita são listas diferentes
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

            {/* Tipo */}
            <div className="grid grid-cols-3 gap-1 rounded-2xl bg-gray-100 p-1 dark:bg-gray-800">
                {TAB_ORDER.map((value) => (
                    <button
                        key={value}
                        type="button"
                        onClick={() => changeType(value)}
                        className={`rounded-xl px-1 py-2.5 text-xs font-semibold transition sm:text-sm ${type === value ? TYPES[value].tab : "text-gray-600 dark:text-gray-400"
                            }`}
                    >
                        {TYPES[value].label}
                    </button>
                ))}
            </div>

            {/* Valor */}
            <div className={`mt-4 rounded-3xl p-6 text-center ${style.soft}`}>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Valor</p>
                <div className="mt-2 flex items-baseline justify-center gap-2">
                    <span className="text-xl font-semibold text-gray-400">R$</span>
                    <input
                        name="amount"
                        value={amountText}
                        onChange={(e) => setAmountText(e.target.value.replace(/[^0-9.,]/g, ""))}
                        inputMode="decimal"
                        placeholder="0,00"
                        aria-label="Valor"
                        className={`w-52 bg-transparent text-center text-5xl! font-bold tracking-tight outline-none placeholder:text-gray-300 dark:placeholder:text-gray-600 ${style.amount}`}
                    />
                </div>
            </div>

            <input
                name="description"
                maxLength={100}
                defaultValue={initial.description}
                placeholder={`Descrição (opcional, padrão: ${fallbackDescription})`}
                className={`${inputClass} mt-4 py-3`}
            />

            {/* Data */}
            <Section label="Data">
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
                        className="rounded-full border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
                    />
                </div>
            </Section>

            {/* Conta */}
            <Section label={isTransfer ? "De" : type === "income" ? "Recebe em" : "Paga com"}>
                <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-none">
                    {accounts.map((a) => (
                        <Chip key={a.id} selected={a.id === accountId} onClick={() => setAccountId(a.id)}>
                            {a.name}
                        </Chip>
                    ))}
                </div>
            </Section>

            {isTransfer && (
                <Section label="Para">
                    <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-none">
                        {accounts.map((a) => (
                            <Chip key={a.id} selected={a.id === toAccountId} onClick={() => setToAccountId(a.id)}>
                                {a.name}
                            </Chip>
                        ))}
                    </div>
                    {toAccountId !== "" && toAccountId === accountId && (
                        <p className="mt-2 text-xs text-red-600">A conta de destino deve ser diferente da origem.</p>
                    )}
                </Section>
            )}

            {/* Categoria */}
            {!isTransfer && (
                <Section label="Categoria">
                    {categoryList.length === 0 ? (
                        <p className="text-sm text-gray-500">Nenhuma categoria.</p>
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
                                        className={`relative flex flex-col items-center gap-1.5 rounded-2xl border p-2.5 text-center text-xs font-medium transition active:scale-95 ${selected
                                            ? "border-green-600 bg-green-50 dark:bg-green-950/40"
                                            : "border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
                                            }`}
                                    >
                                        {selected && (
                                            <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-green-600 text-white">
                                                <Check className="h-3 w-3" strokeWidth={3} />
                                            </span>
                                        )}
                                        <span
                                            className="flex h-10 w-10 items-center justify-center rounded-full"
                                            style={{ backgroundColor: `${c.color}26`, color: c.color }}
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
                className="mt-6 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
            >
                <summary className="cursor-pointer text-sm font-medium text-gray-600 dark:text-gray-400">Mais detalhes</summary>
                <div className="mt-4 space-y-4">
                    <div>
                        <label className="text-xs font-semibold uppercase tracking-wide text-gray-500">Forma de pagamento</label>
                        <select name="payment_method" defaultValue={initial.paymentMethod} className={inputClass}>
                            <option value="">Não informar</option>
                            {Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="text-xs font-semibold uppercase tracking-wide text-gray-500">Observações</label>
                        <input
                            name="notes"
                            maxLength={500}
                            defaultValue={initial.notes}
                            placeholder="Opcional"
                            className={inputClass}
                        />
                    </div>
                </div>
            </details>

            <label className="mt-4 flex items-center gap-2 px-1 text-sm text-gray-700 dark:text-gray-300">
                <input
                    type="checkbox"
                    name="paid"
                    checked={paid}
                    onChange={(e) => setPaid(e.target.checked)}
                    className="h-4 w-4 accent-green-600"
                />
                Já foi {type === "income" ? "recebido" : isTransfer ? "realizado" : "pago"}
            </label>

            {/* Barra de salvar (fixa no rodapé no celular) */}
            <div className="sticky bottom-0 -mx-4 mt-6 bg-gray-50/90 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl dark:bg-gray-950/90 md:static md:mx-0 md:bg-transparent md:px-0 md:backdrop-blur-none">
                {state.error && <p className="mb-2 text-sm text-red-600">{state.error}</p>}
                <div className="flex gap-2">
                    <button
                        type="submit"
                        disabled={!canSave || pending}
                        className={`flex-1 rounded-xl px-4 py-3 text-sm font-semibold text-white transition disabled:opacity-50 ${style.save}`}
                    >
                        {pending ? "Salvando..." : "Salvar alterações"}
                    </button>
                    <Link
                        href={cancelHref}
                        className="flex items-center rounded-xl border border-gray-300 px-4 py-3 text-sm font-semibold transition hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-800"
                    >
                        Cancelar
                    </Link>
                </div>
            </div>
        </form>
    );
}