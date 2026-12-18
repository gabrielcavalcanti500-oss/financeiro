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
          ? "sticky top-0 z-10 bg-[#eef8f4]/85 pt-[env(safe-area-inset-top)] backdrop-blur-xl dark:bg-gray-950/85 md:absolute md:inset-x-0 md:top-0 md:z-20 md:bg-transparent md:pt-9 md:backdrop-blur-none"
          : "sticky top-0 z-10 bg-[#eef8f4]/85 pt-[env(safe-area-inset-top)] backdrop-blur-xl dark:bg-gray-950/85"
      }
    >
      <div className="mx-auto flex h-14 max-w-[90rem] items-center justify-between px-4 md:h-12 md:justify-end md:px-8">
        <div className="md:hidden">{brand}</div>
        <div className="flex items-center gap-2 md:gap-3">{right}</div>
      </div>
    </header>
  );
}
