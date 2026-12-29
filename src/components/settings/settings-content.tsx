import Link from "next/link";
import { connection } from "next/server";
import {
    BarChart3,
    CalendarClock,
    DatabaseBackup,
    LayoutGrid,
    PiggyBank,
    Sun,
    Tags,
    Target,
    UserRound,
    Wallet,
} from "lucide-react";
import { Collapsible } from "@/components/ui/collapsible";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { createClient } from "@/lib/supabase/server";
import { panelClass } from "@/lib/ui/form-styles";
import { ExportData } from "./export-data";
import { ProfileForm } from "./profile-form";
import { ThemeToggle } from "./theme-toggle";

const SECTION_LINK =
    "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-slate-600 transition hover:bg-emerald-50 hover:text-emerald-700 active:scale-95 dark:text-gray-300 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-400";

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
      {/* Navegação rápida entre as seções (fica visível durante a rolagem) */}
      <nav
        aria-label="Seções dos ajustes"
        className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-20 -mx-4 overflow-x-auto bg-[#eef8f4]/85 px-4 py-1.5 backdrop-blur-xl [scrollbar-width:none] dark:bg-gray-950/85 md:top-12 md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden"
      >
        <div className="flex w-max gap-1 rounded-full border border-gray-200/80 bg-white/90 p-1 shadow-sm dark:border-gray-800 dark:bg-gray-900/90">
          <a href="#perfil" className={SECTION_LINK}>
            <UserRound className="h-3.5 w-3.5" />
            Perfil
          </a>
          <a href="#atalhos" className={SECTION_LINK}>
            <LayoutGrid className="h-3.5 w-3.5" />
            Atalhos
          </a>
          <a href="#aparencia" className={SECTION_LINK}>
            <Sun className="h-3.5 w-3.5" />
            Aparência
          </a>
          <a href="#dados" className={SECTION_LINK}>
            <DatabaseBackup className="h-3.5 w-3.5" />
            Dados e backup
          </a>
        </div>
      </nav>

      <section id="perfil" className={`${panelClass} flex scroll-mt-32 items-center gap-3 md:scroll-mt-24`}>
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-green-500 to-emerald-700 text-lg font-bold text-white sm:h-14 sm:w-14 sm:text-xl">
          {initial}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-semibold sm:text-lg">{fullName || "Sem nome"}</p>
          <p className="truncate text-xs text-gray-500 sm:text-sm">{email}</p>
        </div>
        <SignOutButton />
      </section>

      <Collapsible icon={UserRound} title="Editar perfil">
        <ProfileForm fullName={fullName} email={email} />
      </Collapsible>

      <section id="atalhos" className="scroll-mt-32 md:scroll-mt-24">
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

      <section id="aparencia" className="scroll-mt-32 md:scroll-mt-24">
        <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-gray-500">Aparência</h2>
        <div className={`${panelClass} mt-2`}>
          <ThemeToggle />
        </div>
      </section>

      <div id="dados" className="scroll-mt-32 md:scroll-mt-24">
        <ExportData />
      </div>
    </div>
  );
}