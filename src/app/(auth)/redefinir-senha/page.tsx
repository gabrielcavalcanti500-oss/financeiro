"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AuthField } from "@/components/auth/auth-field";
import { AuthShell } from "@/components/auth/auth-shell";
import { createClient } from "@/lib/supabase/client";

const schema = z
    .object({
        password: z.string().min(8, "Mínimo de 8 caracteres"),
        confirm: z.string(),
    })
    .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "As senhas não conferem" });
type FormData = z.infer<typeof schema>;

type Status = "checking" | "ready" | "invalid";

export default function RedefinirSenhaPage() {
    const router = useRouter();
    const [status, setStatus] = useState<Status>("checking");
    const [error, setError] = useState<string | null>(null);
    const started = useRef(false);
    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<FormData>({ resolver: zodResolver(schema) });

    useEffect(() => {
        // Roda uma vez só (em desenvolvimento o React executa duas).
        if (started.current) return;
        started.current = true;

        // Lê o acesso que veio no endereço (depois do #) ANTES de criar o cliente do Supabase.
        const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
        const accessToken = hash.get("access_token");
        const refreshToken = hash.get("refresh_token");
        const type = hash.get("type");

        async function init() {
            const supabase = createClient();

            if (accessToken && refreshToken && type === "recovery") {
                const { error } = await supabase.auth.setSession({
                    access_token: accessToken,
                    refresh_token: refreshToken,
                });
                // Tira o acesso do endereço, para não ficar no histórico do navegador.
                window.history.replaceState(null, "", window.location.pathname);
                setStatus(error ? "invalid" : "ready");
                return;
            }

            // Sem acesso no endereço (ex.: recarregou a página): só segue se já houver sessão.
            const { data } = await supabase.auth.getSession();
            setStatus(data.session ? "ready" : "invalid");
        }

        init();
    }, []);

    async function onSubmit(values: FormData) {
        setError(null);
        const supabase = createClient();
        const { error } = await supabase.auth.updateUser({ password: values.password });

        if (error) {
            if (error.code === "same_password") {
                setError("Escolha uma senha diferente da atual.");
            } else if (error.message.toLowerCase().includes("session")) {
                setStatus("invalid");
            } else {
                setError("Não foi possível salvar a nova senha. Tente de novo.");
            }
            return;
        }

        // Encerra a sessão em outros aparelhos: quem tinha a senha antiga é desconectado.
        await supabase.auth.signOut({ scope: "others" });
        router.push("/dashboard");
        router.refresh();
    }

    if (status === "checking") {
        return (
            <AuthShell title="Nova senha">
                <div className="h-32 animate-pulse rounded-2xl bg-gray-100 dark:bg-gray-800" />
            </AuthShell>
        );
    }

    if (status === "invalid") {
        return (
            <AuthShell title="Link expirado">
                <p className="text-sm text-gray-500">Esse link não vale mais (já foi usado ou expirou). Peça um novo para continuar.</p>
                <Link
                    href="/esqueci-senha"
                    className="mt-5 inline-block w-full rounded-2xl bg-linear-to-r from-brand-600 to-emerald-600 px-4 py-3 shadow-[0_16px_30px_-16px_rgba(11,134,212,0.85)] text-center text-sm font-bold text-white transition hover:brightness-105"
                >
                    Pedir novo link
                </Link>
            </AuthShell>
        );
    }

    return (
        <AuthShell title="Nova senha" subtitle="Escolha uma senha nova para a sua conta.">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                <AuthField
                    label="Nova senha"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Mínimo de 8 caracteres"
                    error={errors.password?.message}
                    {...register("password")}
                />

                <AuthField
                    label="Repita a senha"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Digite de novo"
                    error={errors.confirm?.message}
                    {...register("confirm")}
                />

                {error && (
                    <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>
                )}

                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full rounded-2xl bg-linear-to-r from-brand-600 to-emerald-600 px-4 py-3 shadow-[0_16px_30px_-16px_rgba(11,134,212,0.85)] text-sm font-bold text-white transition hover:brightness-105 active:scale-[0.99] disabled:opacity-60"
                >
                    {isSubmitting ? "Salvando..." : "Salvar nova senha"}
                </button>
            </form>
        </AuthShell>
    );
}