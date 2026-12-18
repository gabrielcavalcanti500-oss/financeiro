"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ChartNoAxesCombined } from "lucide-react";
import { BrandMark } from "@/components/brand/brand-mark";
import { NAV_ITEMS } from "./nav-items";
import { SignOutButton } from "./sign-out-button";

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col overflow-hidden bg-[#043229] text-white md:flex">
      {/* Formas suaves no fundo verde-escuro */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 top-1/3 h-72 w-72 rounded-full bg-emerald-400/10 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-20 -right-16 h-64 w-64 rounded-full bg-emerald-500/15 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-24 bottom-28 h-56 w-56 rounded-full bg-teal-400/10 blur-3xl"
      />

      <div className="relative px-5 pb-5 pt-6">
        <BrandMark onDark />
      </div>

      <nav className="relative flex-1 overflow-y-auto px-4 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <ul className="space-y-1.5">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(href + "/");
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3.5 rounded-full px-4 py-3 text-sm transition ${active
                    ? "bg-linear-to-r from-emerald-500 to-green-600 font-semibold text-white shadow-lg shadow-emerald-950/40"
                    : "font-medium text-white/75 hover:bg-white/5 hover:text-white"
                    }`}
                >
                  <Icon className="h-5 w-5 shrink-0" strokeWidth={active ? 2.4 : 2} />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="relative px-4 pb-4">
        <Link
          href="/relatorios"
          className="block overflow-hidden rounded-2xl border border-white/10 bg-linear-to-br from-emerald-600/70 to-emerald-900/40 p-4 transition hover:from-emerald-500/70 hover:to-emerald-800/40"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-400/20 text-emerald-300">
              <ChartNoAxesCombined className="h-5 w-5" />
            </span>
            <p className="text-xs font-medium leading-relaxed text-white/85">
              Organize suas finanças com mais facilidade!
            </p>
          </div>
          <span className="mt-3 flex items-center gap-1.5 pl-13 text-xs font-semibold text-white">
            Saiba mais <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>
      </div>

      <div className="relative border-t border-white/10 px-4 py-3">
        <SignOutButton />
      </div>
    </aside>
  );
}
