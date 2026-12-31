import { Suspense } from "react";
import { BottomNav } from "@/components/layout/bottom-nav";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="app-bg relative min-h-dvh overflow-x-clip text-slate-900 dark:text-gray-50">
      {/* Manchas suaves de fundo nas cores do ícone (azul e verde) */}
      <div
        aria-hidden
        className="pointer-events-none fixed -right-56 -top-72 h-[36rem] w-[36rem] rounded-full bg-brand-200/35 blur-3xl dark:bg-brand-900/25"
      />
      <div
        aria-hidden
        className="pointer-events-none fixed -bottom-64 left-40 h-[28rem] w-[28rem] rounded-full bg-emerald-200/30 blur-3xl dark:bg-emerald-900/20"
      />

      {/* Os menus leem o endereço atual (usePathname), que só existe na requisição.
          O Suspense permite que o resto da página seja pré-gerado. */}
      <Suspense fallback={null}>
        <Sidebar />
      </Suspense>

      <div className="relative md:ml-[16.5rem]">
        <Suspense fallback={null}>
          <Topbar />
        </Suspense>
        <main className="mx-auto max-w-[90rem] px-4 pb-32 pt-2 md:px-6 md:pb-10 md:pt-7 lg:px-8">{children}</main>
      </div>

      <Suspense fallback={null}>
        <BottomNav />
      </Suspense>
    </div>
  );
}
