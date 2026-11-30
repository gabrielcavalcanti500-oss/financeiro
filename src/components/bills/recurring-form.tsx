"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createRecurring, type ActionState } from "@/app/(dashboard)/a-pagar/actions";

type Option = { id: string; name: string };
type Category = { id: string; name: string; type: "income" | "expense" };

const initialState: ActionState = {};

const inputClass =
    "mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-600/20 dark:border-gray-700 dark:bg-gray-950";
const labelClass = "text-sm font-medium text-gray-700 dark:text-gray-300";

function Segmented<T extends string>({
    value,
    onChange,
    options,
}: {
    value: T;
    onChange: (v: T) => void;
    options: { value: T; label: string; active: string }[];
}) {
    return (
        <div className="grid gap-1 rounded-xl bg-gray-100 p-1 dark:bg-gray-800" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
            {options.map((o) => (
                <button
                    key={o.value}
                    type="button"
                    onClick={() => onChange(o.value)}
                    className={`rounded-lg px-2 py-2 text-sm font-medium transition ${value === o.value ? o.active : "text-gray-600 dark:text-gray-400"
                        }`}
                >
                    {o.label}
                </button>
            ))}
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
        <form
            ref={formRef}
            action={formAction}
            className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900"
        >
            <h2 className="font-semibold">Nova conta fixa</h2>
            <input type="hidden" name="type" value={type} />
            <input type="hidden" name="pay_with" value={useCard ? "card" : "account"} />

            <div className="mt-4 space-y-3">
                <Segmented
                    value={type}
                    onChange={(v) => {
                        setType(v);
                        if (v === "income") setPayWith("account");
                    }}
                    options={[
                        { value: "expense", label: "Despesa", active: "bg-red-600 text-white" },
                        { value: "income", label: "Receita", active: "bg-green-600 text-white" },
                    ]}
                />

                {type === "expense" && cards.length > 0 && (
                    <Segmented
                        value={payWith}
                        onChange={setPayWith}
                        options={[
                            { value: "account", label: "Em conta", active: "bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-gray-50" },
                            { value: "card", label: "No cartão", active: "bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-gray-50" },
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
                    <input name="amount" required inputMode="decimal" placeholder="0,00" className={inputClass} />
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

            <p className="mt-4 text-xs text-gray-500">
                {useCard
                    ? "A compra entra na fatura do cartão sozinha no dia da cobrança de cada mês."
                    : "Cria os lançamentos pendentes dos próximos meses. Eles só mexem no saldo quando você marcar como pago."}
            </p>

            {state.error && <p className="mt-3 text-sm text-red-600">{state.error}</p>}
            {state.success && <p className="mt-3 text-sm text-green-600">Conta fixa criada!</p>}

            <div className="mt-4 flex items-center gap-3">
                <button
                    type="submit"
                    disabled={pending || (type === "expense" && payWith === "account" && accounts.length === 0)}
                    className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-green-700 disabled:opacity-60"
                >
                    {pending ? "Salvando..." : "Criar conta fixa"}
                </button>
                {accounts.length === 0 && (
                    <Link href="/contas" className="text-sm font-medium text-green-600 underline">
                        Criar uma conta
                    </Link>
                )}
            </div>
        </form>
    );
}