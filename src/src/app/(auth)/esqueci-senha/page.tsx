"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MailCheck } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AuthField } from "@/components/auth/auth-field";
import { AuthShell } from "@/components/auth/auth-shell";
import { createClient } from "@supabase/supabase-js";

const schema = z.object({ email: z.string().email("E-mail inválido") });
type FormData = z.infer<typeof schema>;

function ForgotForm() {
    const params = useSearchParams();
    const linkError = params.get("erro") === "link";
    const [sent, setSent] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<FormData>({ resolver: zodResolver(schema) });

    async function onSubmit(values: FormData) {
        setError(null);
        // Cliente simples só para este pedido: o link do e-mail volta com o acesso no endereço,
        // o que funciona em qualquer navegador ou aparelho.
        const supabase = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            {
                auth: {
                    flowType: "implicit",
                    persistSession: false,
                    autoRefreshToken: false,
                    detectSessionInUrl: false,
                    storageKey: "reset-password-flow",
                },
            }
        );
        const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
            redirectTo: `${window.location.origin}/redefinir-senha`,
        });

        if (error) {
            setError(
                error.status === 429
                    ? "Muitas tentativas. Aguarde alguns minutos e tente de novo."
                    : "Não foi possível enviar o e-mail agora. Tente de novo em instantes."
            );
            return;
        }
        // Mesma resposta exista ou não a conta: não revela quais e-mails estão cadastrados.
        setSent(true);
    }

    if (sent) {
        return (
            <AuthShell title="Verifique seu e-mail">
                <div className="text-center">
                    <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400">
                        <MailCheck className="h-6 w-6" />
                    </span>
                    <p className="mt-4 text-sm text-gray-500">
                        Se esse e-mail estiver cadastrado, enviamos um link para você escolher uma nova senha. Olhe também a
                        caixa de spam.
                    </p>
                    <Link
                        href="/login"
                        className="mt-5 inline-block w-full rounded-xl bg-green-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-green-700"
                    >
                        Voltar para o login
                    </Link>
                </div>
            </AuthShell>
        );
    }

    return (
        <AuthShell
            title="Esqueci minha senha"
            subtitle="Digite seu e-mail e enviaremos um link para criar uma nova senha."
            footer={
                <Link href="/login" className="font-semibold text-green-600 hover:underline">
                    Voltar para o login
                </Link>
            }
        >
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                {linkError && (
                    <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                        Esse link não vale mais (já foi usado ou expirou). Peça um novo abaixo.
                    </p>
                )}

                <AuthField
                    label="E-mail"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    placeholder="voce@email.com"
                    error={errors.email?.message}
                    {...register("email")}
                />

                {error && (
                    <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>
                )}

                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full rounded-xl bg-green-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-green-700 active:scale-[0.99] disabled:opacity-60"
                >
                    {isSubmitting ? "Enviando..." : "Enviar link"}
                </button>
            </form>
        </AuthShell>
    );
}

export default function EsqueciSenhaPage() {
    return (
        <Suspense fallback={null}>
            <ForgotForm />
        </Suspense>
    );
}