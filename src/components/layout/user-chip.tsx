import Link from "next/link";
import { connection } from "next/server";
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
            className="flex items-center gap-2 rounded-full border border-gray-200/80 bg-white py-1 pl-1 pr-1 shadow-sm transition hover:bg-gray-100 active:scale-95 md:pr-3 dark:border-gray-800 dark:bg-gray-900 dark:hover:bg-gray-800"
        >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-linear-to-br from-green-500 to-emerald-700 text-sm font-bold text-white">
                {initial}
            </span>
            {firstName && <span className="hidden text-sm font-medium md:block">{firstName}</span>}
        </Link>
    );
}