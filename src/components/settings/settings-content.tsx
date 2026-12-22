import Link from "next/link";
import { connection } from "next/server";
import { BarChart3, CalendarClock, PiggyBank, Tags, Target, UserRound, Wallet } from "lucide-react";
import { Collapsible } from "@/components/ui/collapsible";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { createClient } from "@/lib/supabase/server";
import { panelClass } from "@/lib/ui/form-styles";
import { ExportData } from "./export-data";
import { ProfileForm } from "./profile-form";
import { ThemeToggle } from "./theme-toggle";

const SHORTCUTS = [
  {
    href: "/categorias",
    label: "Categorias",
    description: "Crie, edite e escolha cores",
    icon: Tags,
    tint: "bg-pink-100 text-pink-600 dark:bg-pink-950 dark:text-pink-400",
  },
  {
    href: "/orcamentos",
    label: "Orçamentos",
    description: "Limites mensais por categoria",
    icon: PiggyBank,
    tint: "bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-400",
  },
  {
    href: "/metas",
    label: "Metas",
    description: "Objetivos e quanto já guardou",
    icon: Target,
    tint: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400",
  },
  {
    href: "/relatorios",
    label: "Relatórios",
    description: "Resumo mensal e anual",
    icon: BarChart3,
    tint: "bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400",
  },
  {
    href: "/contas",
    label: "Contas",
    description: "Saldos, editar e arquivar",
    icon: Wallet,
    tint: "bg-sky-100 text-sky-600 dark:bg-sky-950 dark:text-sky-400",
  },
  {
    href: "/a-pagar",
    label: "A pagar",
    description: "Contas, faturas e fixas",
    icon: CalendarClock,
    tint: "bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-400",
  },
];

export async function SettingsContent() {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("full_name")
    .maybeSingle();

  if (error) console.error("configuracoes:", error.code, error.message);

  const fullName = profile?.full_name ?? "";
  const email = user?.email ?? "";
  const initial = (fullName || email || "?").trim().charAt(0).toUpperCase();

  return (
    <div className="space-y-5">
      <section className={`${panelClass} flex items-center gap-4`}>
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-green-500 to-emerald-700 text-xl font-bold text-white">
          {initial}
        </span>
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold">{fullName || "Sem nome"}</p>
          <p className="truncate text-sm text-gray-500">{email}</p>
        </div>
      </section>

      <Collapsible icon={UserRound} title="Editar perfil">
        <ProfileForm fullName={fullName} email={email} />
      </Collapsible>

      <section>
        <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-gray-500">Aparência</h2>
        <div className={`${panelClass} mt-2`}>
          <ThemeToggle />
        </div>
      </section>

      <ExportData />

      <section>
        <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-gray-500">Atalhos</h2>
        <ul className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {SHORTCUTS.map(({ href, label, description, icon: Icon, tint }) => (
            <li key={href}>
              <Link
                href={href}
                className="block h-full rounded-3xl border border-gray-200/80 bg-white p-4 shadow-sm transition hover:shadow-md active:scale-[0.98] dark:border-gray-800 dark:bg-gray-900"
              >
                <span className={`flex h-10 w-10 items-center justify-center rounded-full ${tint}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <span className="mt-3 block font-semibold">{label}</span>
                <span className="mt-0.5 block text-xs text-gray-500">{description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className={panelClass}>
        <SignOutButton />
      </section>
    </div>
  );
}