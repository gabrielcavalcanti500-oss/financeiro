import { Suspense } from "react";
import { FileUp } from "@/components/ui/icons";
import { ImportContent } from "@/components/import/import-content";

// Página privada e dinâmica (depende do login e do parâmetro ?cartao=): sem pré-geração no build.
export const instant = false;

function ImportSkeleton() {
    return (
        <div className="animate-pulse space-y-5 sm:space-y-6">
            <div className="h-72 rounded-3xl bg-white/80 shadow-sm dark:bg-gray-900/80" />
            <div className="grid gap-3 sm:grid-cols-3">
                <div className="h-28 rounded-3xl bg-white/80 dark:bg-gray-900/80" />
                <div className="h-28 rounded-3xl bg-white/80 dark:bg-gray-900/80" />
                <div className="h-28 rounded-3xl bg-white/80 dark:bg-gray-900/80" />
            </div>
        </div>
    );
}

export default async function ImportarPage({
    searchParams,
}: {
    searchParams: Promise<{ cartao?: string }>;
}) {
    const query = await searchParams;
    const initialCardId = query.cartao?.trim() || undefined;

    return (
        <div className="mx-auto max-w-5xl space-y-5 sm:space-y-6">
            <header className="animate-fade-up flex items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-emerald-400 via-emerald-500 to-teal-600 text-white shadow-[0_12px_25px_-12px_rgba(5,150,105,0.75)] sm:h-14 sm:w-14">
                    <FileUp className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={2.1} />
                </span>
                <div className="min-w-0">
                    <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                        Importar extrato ou fatura
                    </h1>
                    <p className="mt-0.5 text-sm text-slate-500 dark:text-gray-400">
                        Traga seu OFX ou CSV do banco com prévia, categorias sugeridas e proteção contra duplicados.
                    </p>
                </div>
            </header>
            <Suspense fallback={<ImportSkeleton />}>
                <ImportContent initialCardId={initialCardId} />
            </Suspense>
        </div>
    );
}
