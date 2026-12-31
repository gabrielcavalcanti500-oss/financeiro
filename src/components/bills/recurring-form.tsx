"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
    ArrowDownRight,
    ArrowUpRight,
    CreditCard,
    Landmark,
    LoaderCircle,
    type LucideIcon,
} from "@/components/ui/icons";
import { createRecurring, type ActionState } from "@/app/(dashboard)/a-pagar/actions";
import { maskMoneyInput } from "@/lib/finance/money";
import { inputClass, labelClass, primaryButton } from "@/lib/ui/form-styles";

type Option = { id: string; name: string };
type Category = { id: string; name: string; type: "income" | "expense" };

const initialState: ActionState = {};

function Segmented<T extends string>({
    value,
    onChange,
    options,
}: {
    value: T;
    onChange: (v: T) => void;
    options: { value: T; label: string; active: string; icon?: LucideIcon }[];
}) {
    return (
        <div
            className="grid gap-1 rounded-2xl bg-slate-100/80 p-1.5 dark:bg-gray-800/70"
            style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}
        >
            {options.map((o) => {
                const Icon = o.icon;
                const active = value === o.value;
                return (
                    <button
                        key={o.value}
                        type="button"
                        onClick={() => onChange(o.value)}
                        aria-pressed={active}
                        className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-sm font-semibold transition active:scale-[0.98] ${active
                            ? o.active
                            : "text-slate-500 hover:text-slate-700 dark:text-gray-400 dark:hover:text-gray-200"
                            }`}
                    >
                        {Icon && <Icon className="h-4 w-4 shrink-0" strokeWidth={2.3} />}
                        {o.label}
                    </button>
                );
            })}
        </div>
    );
}

export function RecurringForm({
    accounts,
    cards,
    categories,
    defaultMonth,
}: {
    accounts: Option[];
    cards: Option[];
    categories: Category[];
    defaultMonth: string; // YYYY-MM
}) {
    const [state, formAction, pending] = useActionState(createRecurring, initialState);
    const [type, setType] = useState<"expense" | "income">("expense");
    const [payWith, setPayWith] = useState<"account" | "card">("account");
    const formRef = useRef<HTMLFormElement>(null);

    useEffect(() => {
        if (state.success) formRef.current?.reset();
    }, [state]);

    const useCard = type === "expense" && payWith === "card";
    const categoryList = categories.filter((c) => c.type === type);

    return (
        <form ref={formRef} action={formAction}>
            <input type="hidden" name="type" value={type} />
            <input type="hidden" name="pay_with" value={useCard ? "card" : "account"} />

            <div className="space-y-3">
                <Segmented
                    value={type}
                    onChange={(v) => {
                        setType(v);
                        if (v === "income") setPayWith("account");
                    }}
                    options={[
                        {
                            value: "expense",
                            label: "Despesa",
                            icon: ArrowDownRight,
                            active:
                                "bg-linear-to-br from-rose-500 to-red-600 text-white shadow-[0_10px_20px_-10px_rgba(225,29,72,0.7)]",
                        },
                        {
                            value: "income",
                            label: "Receita",
                            icon: ArrowUpRight,
                            active:
                                "bg-linear-to-br from-emerald-500 to-brand-600 text-white shadow-[0_10px_20px_-10px_rgba(5,150,105,0.65)]",
                        },
                    ]}
                />

                {type === "expense" && cards.length > 0 && (
                    <Segmented
                        value={payWith}
                        onChange={setPayWith}
                        options={[
                            {
                                value: "account",
                                label: "Em conta",
                                icon: Landmark,
                                active: "bg-white text-slate-800 shadow-sm dark:bg-gray-700 dark:text-gray-50",
                            },
                            {
                                value: "card",
                                label: "No cartão",
                                icon: CreditCard,
                                active: "bg-white text-slate-800 shadow-sm dark:bg-gray-700 dark:text-gray-50",
                            },
                        ]}
                    />
                )}
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                    <label className={labelClass}>Descrição</label>
                    <input name="description" required maxLength={100} placeholder="Ex.: Netflix" className={inputClass} />
                </div>

                <div>
                    <label className={labelClass}>Valor</label>
                    <div className="relative mt-1.5">
                        <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-semibold text-slate-400">
                            R$
                        </span>
                        <input
                            name="amount"
                            required
                            inputMode="numeric"
                            autoComplete="off"
                            placeholder="0,00"
                            onChange={(e) => {
                                e.currentTarget.value = maskMoneyInput(e.currentTarget.value);
                            }}
                            className={`${inputClass} mt-0 pl-9 tabular-nums`}
                        />
                    </div>
                </div>

                <div>
                    <label className={labelClass}>Dia da cobrança (1 a 28)</label>
                    <input name="day" type="number" min={1} max={28} required placeholder="Ex.: 10" className={inputClass} />
                </div>

                {useCard ? (
                    <div>
                        <label className={labelClass}>Cartão</label>
                        <select name="card_id" required defaultValue="" className={inputClass}>
                            <option value="" disabled>
                                Selecione
                            </option>
                            {cards.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name}
                                </option>
                            ))}
                        </select>
                    </div>
                ) : (
                    <div>
                        <label className={labelClass}>{type === "income" ? "Recebe em" : "Paga com a conta"}</label>
                        <select name="account_id" required defaultValue="" className={inputClass}>
                            <option value="" disabled>
                                Selecione
                            </option>
                            {accounts.map((a) => (
                                <option key={a.id} value={a.id}>
                                    {a.name}
                                </option>
                            ))}
                        </select>
                    </div>
                )}

                <div>
                    <label className={labelClass}>Categoria</label>
                    {/* key recria o campo ao trocar entre receita e despesa */}
                    <select key={type} name="category_id" defaultValue="" className={inputClass}>
                        <option value="">Sem categoria</option>
                        {categoryList.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className={labelClass}>Começa em</label>
                    <input name="start" type="month" required defaultValue={defaultMonth} min={defaultMonth} className={inputClass} />
                </div>

                <div>
                    <label className={labelClass}>Termina em (opcional)</label>
                    <input name="end" type="month" min={defaultMonth} className={inputClass} />
                </div>
            </div>

            <p className="mt-4 rounded-2xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-500 dark:bg-gray-950/50 dark:text-gray-400">
                {useCard
                    ? "A compra entra na fatura do cartão sozinha no dia da cobrança de cada mês."
                    : "Cria os lançamentos pendentes dos próximos meses. Eles só mexem no saldo quando você marcar como pago."}
            </p>

            {state.error && (
                <p className="mt-3 rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
                    {state.error}
                </p>
            )}
            {state.success && (
                <p className="mt-3 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                    Conta fixa criada!
                </p>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                    type="submit"
                    disabled={pending || (type === "expense" && payWith === "account" && accounts.length === 0)}
                    className={`${primaryButton} gap-2 shadow-[0_12px_25px_-14px_rgba(5,150,105,0.9)]`}
                >
                    {pending && <LoaderCircle className="h-4 w-4 animate-spin" />}
                    {pending ? "Salvando..." : "Criar conta fixa"}
                </button>
                {accounts.length === 0 && (
                    <Link href="/contas" className="text-sm font-semibold text-emerald-600 hover:underline dark:text-emerald-400">
                        Criar uma conta
                    </Link>
                )}
            </div>
        </form>
    );
}
