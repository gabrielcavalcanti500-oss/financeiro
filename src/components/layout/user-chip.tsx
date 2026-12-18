import Link from "next/link";
import { connection } from "next/server";
import { ChevronDown } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export async function UserChip() {
    await connection();

    const supabase = await createClient();
    const { data: profile } = await supabase.from("profiles").select("full_name").maybeSingle();

    const name = (profile?.full_name ?? "").trim();
    const initial = (name || "?").charAt(0).toUpperCase();
    const firstName = name.split(/\s+/)[0];

    return (
        <Link
            href="/configuracoes"
            className="flex items-center gap-2 rounded-full border border-white/70 bg-white/90 py-1 pl-1 pr-1 shadow-[0_10px_28px_-16px_rgba(6,78,59,0.45)] transition hover:bg-white active:scale-95 md:pr-2.5 dark:border-gray-800 dark:bg-gray-900 dark:hover:bg-gray-800"
        >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-linear-to-br from-emerald-400 to-green-600 text-sm font-bold text-white">
                {initial}
            </span>
            {firstName && (
                <span className="hidden text-sm font-semibold text-slate-800 md:block dark:text-gray-100">
                    {firstName}
                </span>
            )}
            <ChevronDown className="hidden h-4 w-4 text-slate-500 md:block dark:text-gray-400" />
        </Link>
    );
}
