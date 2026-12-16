import Link from "next/link";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function SidebarUser() {
    await connection();

    const supabase = await createClient();
    const [{ data: profile }, { data: userData }] = await Promise.all([
        supabase.from("profiles").select("full_name").maybeSingle(),
        supabase.auth.getUser(),
    ]);

    const name = (profile?.full_name ?? "").trim();
    const email = userData.user?.email ?? "";
    const initial = (name || email || "?").charAt(0).toUpperCase();

    return (
        <Link
            href="/configuracoes"
            className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-gray-100 dark:hover:bg-gray-800"
        >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-green-500 to-emerald-700 text-sm font-bold text-white">
                {initial}
            </span>
            <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{name || "Minha conta"}</span>
                <span className="block truncate text-xs text-gray-500">{email}</span>
            </span>
        </Link>
    );
}