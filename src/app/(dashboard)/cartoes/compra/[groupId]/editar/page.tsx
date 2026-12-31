import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, Pencil } from "@/components/ui/icons";
import { EditCardPurchaseContent } from "@/components/cards/edit-card-purchase-content";

// Página privada e dinâmica (depende do login e do id da compra): sem pré-geração no build.
export const instant = false;

export default function EditarCompraPage({
    params,
}: {
    params: Promise<{ groupId: string }>;
}) {
    return (
        <div className="mx-auto max-w-xl space-y-5">
            <header className="flex items-center gap-3">
                <Link
                    href="/cartoes"
                    aria-label="Voltar para cartões"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-brand-950/[0.06] bg-white/85 text-slate-600 shadow-[0_18px_40px_-28px_rgba(15,50,95,0.55)] backdrop-blur-xl transition hover:bg-white hover:text-brand-700 active:scale-95 dark:border-white/10 dark:bg-white/[0.04] dark:text-gray-300 dark:hover:bg-white/[0.08] dark:hover:text-brand-300"
                >
                    <ArrowLeft className="h-5 w-5" />
                </Link>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-brand-500 to-emerald-500 text-white shadow-[0_12px_25px_-12px_rgba(11,134,212,0.75)]">
                    <Pencil className="h-4.5 w-4.5" strokeWidth={2.3} />
                </span>
                <div className="min-w-0">
                    <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">Editar compra no cartão</h1>
                    <p className="text-xs text-slate-500 dark:text-gray-400 sm:text-sm">
                        Ajuste valor, parcelas, data, cartão ou categoria.
                    </p>
                </div>
            </header>
            <Suspense
                fallback={
                    <div className="h-96 animate-pulse rounded-[1.75rem] border border-brand-950/[0.06] bg-white/70 dark:border-white/[0.07] dark:bg-gray-900/60" />
                }
            >
                <EditCardPurchaseContent params={params} />
            </Suspense>
        </div>
    );
}
