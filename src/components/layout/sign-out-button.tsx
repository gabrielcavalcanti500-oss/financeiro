"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function SignOutButton() {
  const router = useRouter();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <button
      onClick={handleSignOut}
      className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3.5 text-xs font-bold text-rose-600 shadow-sm transition hover:border-rose-300 hover:bg-rose-100 active:scale-95 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-400 dark:hover:border-rose-800 dark:hover:bg-rose-950/60 sm:text-sm"
    >
      <LogOut className="h-4 w-4" />
      Sair
    </button>
  );
}
