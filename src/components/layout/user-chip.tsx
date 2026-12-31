import Link from "next/link";
import { connection } from "next/server";
import { ChevronDown } from "@/components/ui/icons";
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
            className="flex items-center gap-2 rounded-full border border-white/80 bg-white/85 py-1 pl-1 pr-1 shadow-[0_12px_30px_-18px_rgba(15,50,95,0.55)] backdrop-blur transition hover:bg-white active:scale-95 md:pr-2.5 dark:border-white/10 dark:bg-white/[0.06] dark:hover:bg-white/10"
        >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-linear-to-br from-brand-500 to-emerald-500 text-sm font-bold text-white shadow-[0_6px_14px_-6px_rgba(22,159,240,0.8)]">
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
