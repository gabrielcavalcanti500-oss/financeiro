"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "@/components/ui/icons";
import { NAV_ITEMS } from "./nav-items";

type Item = (typeof NAV_ITEMS)[number];

function NavLink({ item, pathname }: { item: Item; pathname: string }) {
  const { href, label, icon: Icon } = item;
  const active = pathname === href || pathname.startsWith(href + "/");
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`group flex flex-col items-center gap-0.5 pb-1.5 pt-1.5 text-[10px] font-semibold transition-colors ${
        active ? "text-brand-700 dark:text-brand-300" : "text-slate-500 dark:text-gray-400"
      }`}
    >
      <span
        className={`flex h-8 w-14 items-center justify-center rounded-full transition-all duration-200 group-active:scale-95 ${
          active
            ? "bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300"
            : "group-active:bg-slate-100 dark:group-active:bg-white/5"
        }`}
      >
        <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 2} />
      </span>
      <span className="max-w-full truncate">{label}</span>
    </Link>
  );
}

export function BottomNav() {
  const pathname = usePathname();

  // Nas telas de lançamento/edição a barra some: o botão Salvar ocupa o rodapé.
  if (
    pathname.startsWith("/lancamentos/novo") ||
    (pathname.startsWith("/lancamentos/") && pathname.endsWith("/editar")) ||
    (pathname.startsWith("/cartoes/compra/") && pathname.endsWith("/editar"))
  ) {
    return null;
  }

  const items = NAV_ITEMS.filter((i) => i.mobile);
  const half = Math.ceil(items.length / 2);
  const left = items.slice(0, half);
  const right = items.slice(half);

  return (
    <nav className="fixed inset-x-3 bottom-3 z-30 rounded-[1.75rem] border border-white/70 bg-white/85 pb-[max(env(safe-area-inset-bottom),0.25rem)] shadow-[0_24px_50px_-20px_rgba(12,22,42,0.45)] backdrop-blur-2xl dark:border-white/10 dark:bg-navy-950/90 md:hidden">
      <ul className="mx-auto flex max-w-lg items-stretch px-2">
        {left.map((item) => (
          <li key={item.href} className="flex-1">
            <NavLink item={item} pathname={pathname} />
          </li>
        ))}

        <li className="flex flex-1 justify-center">
          <Link
            href="/lancamentos/novo"
            aria-label="Novo lançamento"
            className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-linear-to-br from-[#169ff0] to-[#10c47c] text-white shadow-[0_16px_30px_-12px_rgba(22,159,240,0.85)] ring-4 ring-white transition active:scale-95 dark:ring-navy-950"
          >
            <Plus className="h-7 w-7" strokeWidth={2.6} />
          </Link>
        </li>

        {right.map((item) => (
          <li key={item.href} className="flex-1">
            <NavLink item={item} pathname={pathname} />
          </li>
        ))}
      </ul>
    </nav>
  );
}
