"use client";

import { LogOut } from "@/components/ui/icons";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function SignOutButton({ className = "", onDark = false }: { className?: string; onDark?: boolean }) {
  const router = useRouter();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const palette = onDark
    ? "border-white/10 bg-white/[0.05] text-white/75 hover:border-rose-400/30 hover:bg-rose-500/15 hover:text-rose-200"
    : "border-rose-200 bg-rose-50 text-rose-600 shadow-sm hover:border-rose-300 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-400 dark:hover:border-rose-800 dark:hover:bg-rose-950/60";

  return (
    <button
      onClick={handleSignOut}
      className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold transition active:scale-95 sm:text-sm ${palette} ${className}`}
    >
      <LogOut className="h-4 w-4" />
      Sair
    </button>
  );
}
