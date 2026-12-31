"use client";

import { usePathname } from "next/navigation";

/**
 * Moldura da barra superior. No dashboard ela fica sobreposta à faixa do
 * cabeçalho (sino + perfil alinhados à saudação); nas demais telas continua
 * sendo a faixa fixa do topo.
 */
export function TopbarFrame({ brand, right }: { brand: React.ReactNode; right: React.ReactNode }) {
  const pathname = usePathname();
  const isDashboard = pathname === "/dashboard";

  return (
    <header
      className={
        isDashboard
          ? "sticky top-0 z-10 border-b border-navy-900/[0.05] bg-[#f4f8fd]/85 pt-[env(safe-area-inset-top)] backdrop-blur-xl dark:border-white/5 dark:bg-[#0a1120]/85 md:absolute md:inset-x-0 md:top-0 md:z-20 md:border-0 md:bg-transparent md:pt-9 md:backdrop-blur-none"
          : "sticky top-0 z-10 border-b border-navy-900/[0.05] bg-[#f4f8fd]/85 pt-[env(safe-area-inset-top)] backdrop-blur-xl dark:border-white/5 dark:bg-[#0a1120]/85"
      }
    >
      <div className="mx-auto flex h-14 max-w-[90rem] items-center justify-between px-4 md:h-12 md:justify-end md:px-8">
        <div className="md:hidden">{brand}</div>
        <div className="flex items-center gap-2 md:gap-3">{right}</div>
      </div>
    </header>
  );
}
