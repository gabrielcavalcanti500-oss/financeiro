"use client";

import { useActionState, useEffect, useRef } from "react";
import { createGoal, type ActionState } from "@/app/(dashboard)/metas/actions";
import { inputClass, labelClass, primaryButton } from "@/lib/ui/form-styles";

const initialState: ActionState = {};

export function GoalForm({ currentMonth }: { currentMonth: string }) {
    const [state, formAction, pending] = useActionState(createGoal, initialState);
    const formRef = useRef<HTMLFormElement>(null);

    useEffect(() => {
        if (state.success) formRef.current?.reset();
    }, [state]);

    return (
        <form ref={formRef} action={formAction}>
            <div className="grid gap-4 sm:grid-cols-3">
                <div>
                    <label className={labelClass}>Nome</label>
                    <input name="name" required maxLength={60} placeholder="Ex.: Reserva de emergência" className={inputClass} />
                </div>
                <div>
                    <label className={labelClass}>Quanto quer juntar</label>
                    <input name="target" required inputMode="decimal" placeholder="5000,00" className={inputClass} />
                </div>
                <div>
                    <label className={labelClass}>Prazo (opcional)</label>
                    <input name="deadline" type="month" min={currentMonth} className={inputClass} />
                </div>
            </div>

            {state.error && <p className="mt-3 text-sm text-red-600">{state.error}</p>}
            {state.success && <p className="mt-3 text-sm text-green-600">Meta criada!</p>}

            <button type="submit" disabled={pending} className={`${primaryButton} mt-4`}>
                {pending ? "Salvando..." : "Criar meta"}
            </button>
        </form>
    );
}