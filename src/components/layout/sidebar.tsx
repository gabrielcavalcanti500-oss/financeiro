"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { BrandMark } from "@/components/brand/brand-mark";
import { NAV_GROUPS, NAV_ITEMS } from "./nav-items";
import { SignOutButton } from "./sign-out-button";

export function Sidebar({ footer }: { footer?: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-gray-200/80 bg-white md:flex dark:border-gray-800 dark:bg-gray-900">
      <div className="px-5 pb-4 pt-5">
        <BrandMark />
      </div>

      <div className="px-4">
        <Link
          href="/lancamentos/novo"
          className="flex items-center justify-center gap-2 rounded-2xl bg-linear-to-br from-green-500 to-emerald-700 px-3 py-3 text-sm font-semibold text-white shadow-lg shadow-green-900/20 transition hover:brightness-110 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" strokeWidth={2.5} />
          Novo lançamento
        </Link>
      </div>

      <nav className="mt-5 flex-1 space-y-5 overflow-y-auto px-3 pb-4">
        {NAV_GROUPS.map((group) => {
          const items = NAV_ITEMS.filter((i) => i.group === group);
          if (items.length === 0) return null;
          return (
            <div key={group}>
              <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-400">{group}</p>
              <ul className="space-y-0.5">
                {items.map(({ href, label, icon: Icon }) => {
                  const active = pathname === href || pathname.startsWith(href + "/");
                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        aria-current={active ? "page" : undefined}
                        className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition ${active
                          ? "bg-green-600/10 font-semibold text-green-700 dark:bg-green-500/15 dark:text-green-400"
                          : "font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
                          }`}
                      >
                        <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 2} />
                        {label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="space-y-1 border-t border-gray-200/80 p-3 dark:border-gray-800">
        {footer}
        <SignOutButton />
      </div>
    </aside>
  );
}