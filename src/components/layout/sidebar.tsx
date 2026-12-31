"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ChartNoAxesCombined } from "@/components/ui/icons";
import { BrandMark } from "@/components/brand/brand-mark";
import { NAV_GROUPS, NAV_ITEMS } from "./nav-items";
import { SignOutButton } from "./sign-out-button";

export function Sidebar() {
  const pathname = usePathname();

  const grouped = NAV_GROUPS.map((group) => ({
    group,
    items: NAV_ITEMS.filter((item) => item.group === group),
  })).filter((section) => section.items.length > 0);

  return (
    <aside className="fixed inset-y-3 left-3 z-20 hidden w-60 flex-col overflow-hidden rounded-[2rem] border border-white/10 bg-linear-to-b from-[#101c34] via-[#0c1a30] to-[#0a1b27] p-3 text-white shadow-[0_30px_70px_-30px_rgba(6,16,34,0.85)] md:flex">
      {/* Brilhos da marca: azul no topo e verde na base para contraste */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-brand-400/25 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-emerald-500/25 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 bottom-1/4 h-44 w-44 rounded-full bg-emerald-400/10 blur-3xl"
      />
      {/* Fio de luz azul → verde na borda direita */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-10 right-0 w-[2px] bg-linear-to-b from-transparent via-brand-400/40 to-emerald-400/80"
      />

      <div className="relative flex items-center px-2 pb-3 pt-2">
        <BrandMark onDark />
      </div>

      <nav className="relative min-h-0 flex-1 overflow-y-auto px-0.5 pb-3 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {grouped.map((section) => (
          <div key={section.group} className="mb-3.5 last:mb-0">
            <p className="mb-1 px-3 text-[9px] font-bold uppercase tracking-[0.16em] text-white/35">
              {section.group}
            </p>
            <ul className="space-y-0.5">
              {section.items.map(({ href, label, icon: Icon }) => {
                const active = pathname === href || pathname.startsWith(href + "/");
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={`group flex items-center gap-2.5 rounded-xl px-3 py-1.5 text-[13px] transition-all duration-200 ${
                        active
                          ? "bg-white font-bold text-[#0c162a] shadow-[0_10px_22px_-14px_rgba(0,0,0,0.6)]"
                          : "font-medium text-white/70 hover:bg-white/[0.07] hover:text-white"
                      }`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition ${
                          active
                            ? "bg-linear-to-br from-brand-500 to-emerald-500 text-white shadow-[0_8px_16px_-8px_rgba(16,196,124,0.9)]"
                            : "bg-white/[0.04] text-white/70 group-hover:bg-emerald-400/10 group-hover:text-emerald-300"
                        }`}
                      >
                        <Icon className="h-4 w-4" strokeWidth={active ? 2.4 : 2} />
                      </span>
                      {label}
                      {active && (
                        <span
                          aria-hidden
                          className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(39,205,138,0.9)]"
                        />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* O cartão some em telas baixas para não esconder itens do menu */}
      <div className="relative hidden px-0.5 pb-2 [@media(min-height:840px)]:block">
        <Link
          href="/relatorios"
          className="block overflow-hidden rounded-[1.25rem] border border-emerald-400/20 bg-linear-to-br from-emerald-400/25 via-brand-500/10 to-transparent p-3 transition hover:from-emerald-400/35 hover:via-brand-500/15"
        >
          <div className="flex items-start gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-brand-400 to-emerald-400 text-[#0c162a] shadow-[0_8px_16px_-10px_rgba(22,159,240,0.8)]">
              <ChartNoAxesCombined className="h-4 w-4" strokeWidth={2.2} />
            </span>
            <p className="text-[10.5px] font-medium leading-snug text-white/80">
              Organize suas finanças com mais facilidade!
            </p>
          </div>
          <span className="mt-2 flex items-center gap-1 pl-9.5 text-[11px] font-bold text-white">
            Saiba mais <ArrowRight className="h-3 w-3" />
          </span>
        </Link>
      </div>

      <div className="relative border-t border-white/10 px-1 pt-2.5">
        <SignOutButton onDark className="h-9 w-full justify-center text-xs" />
      </div>
    </aside>
  );
}
