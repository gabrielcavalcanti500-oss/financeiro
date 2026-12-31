"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail } from "@/components/ui/icons";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AuthField } from "@/components/auth/auth-field";
import { AuthShell } from "@/components/auth/auth-shell";
import { createClient } from "@/lib/supabase/client";

const schema = z.object({
  fullName: z.string().min(2, "Informe seu nome"),
  email: z.string().email("E-mail inválido"),
  password: z.string().min(8, "Mínimo de 8 caracteres"),
});
type FormData = z.infer<typeof schema>;

export default function CadastroPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormData) {
    setError(null);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: { data: { full_name: values.fullName } },
    });

    if (error) {
      setError(error.message);
      return;
    }
    // Sem sessão = o projeto exige confirmação de e-mail
    if (!data.session) {
      setNeedsConfirmation(true);
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  if (needsConfirmation) {
    return (
      <AuthShell title="Confirme seu e-mail">
        <div className="text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-linear-to-br from-brand-400/25 to-brand-500/10 text-brand-700 dark:from-brand-500/20 dark:to-brand-600/10 dark:text-brand-300">
            <Mail className="h-6 w-6" />
          </span>
          <p className="mt-4 text-sm text-gray-500">
            Enviamos um link de confirmação para o seu e-mail. Depois de confirmar, faça login.
          </p>
          <Link
            href="/login"
            className="mt-5 inline-block w-full rounded-2xl bg-linear-to-r from-brand-600 to-emerald-600 px-4 py-3 shadow-[0_16px_30px_-16px_rgba(11,134,212,0.85)] text-sm font-bold text-white transition hover:brightness-105"
          >
            Ir para o login
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Criar conta"
      subtitle="Comece a organizar suas finanças."
      footer={
        <>
          Já tem conta?{" "}
          <Link href="/login" className="font-semibold text-brand-600 hover:underline">
            Entrar
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <AuthField
          label="Nome"
          autoComplete="name"
          placeholder="Como quer ser chamado"
          error={errors.fullName?.message}
          {...register("fullName")}
        />

        <AuthField
          label="E-mail"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="voce@email.com"
          error={errors.email?.message}
          {...register("email")}
        />

        <AuthField
          label="Senha"
          type="password"
          autoComplete="new-password"
          placeholder="Mínimo de 8 caracteres"
          error={errors.password?.message}
          {...register("password")}
        />

        {error && (
          <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-2xl bg-linear-to-r from-brand-600 to-emerald-600 px-4 py-3 shadow-[0_16px_30px_-16px_rgba(11,134,212,0.85)] text-sm font-bold text-white transition hover:brightness-105 active:scale-[0.99] disabled:opacity-60"
        >
          {isSubmitting ? "Criando..." : "Criar conta"}
        </button>
      </form>
    </AuthShell>
  );
}