import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, Repeat } from "@/components/ui/icons";
import { RecurringContent } from "@/components/bills/recurring-content";

function RecurringSkeleton() {
    return (
        <div className="animate-pulse space-y-5">
            <div className="h-44 rounded-3xl bg-emerald-100/70 dark:bg-gray-800" />
            <div className="h-16 rounded-3xl bg-gray-200/80 dark:bg-gray-800" />
            <div className="grid gap-6 lg:grid-cols-2">
                <div className="h-64 rounded-3xl bg-gray-200/80 dark:bg-gray-800" />
                <div className="h-64 rounded-3xl bg-gray-200/80 dark:bg-gray-800" />
            </div>
        </div>
    );
}

export default function ContasFixasPage() {
    return (
        <div className="mx-auto max-w-5xl space-y-5 sm:space-y-6">
            <header className="animate-fade-up flex items-center gap-3">
                <Link
                    href="/a-pagar"
                    aria-label="Voltar para A pagar"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/70 bg-white/90 text-slate-600 shadow-[0_10px_28px_-18px_rgba(15,50,95,0.45)] backdrop-blur transition hover:bg-white hover:text-emerald-700 active:scale-95 dark:border-gray-800 dark:bg-gray-900/90 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-emerald-400"
                >
                    <ArrowLeft className="h-5 w-5" />
                </Link>
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-emerald-400 via-emerald-500 to-teal-600 text-white shadow-[0_12px_25px_-12px_rgba(5,150,105,0.75)] sm:h-14 sm:w-14">
                    <Repeat className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={2.1} />
                </span>
                <div className="min-w-0">
                    <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                        Contas fixas
                    </h1>
                    <p className="mt-0.5 text-sm text-slate-500 dark:text-gray-400">
                        Despesas e receitas que se repetem todo mês.
                    </p>
                </div>
            </header>
            <Suspense fallback={<RecurringSkeleton />}>
                <RecurringContent />
            </Suspense>
        </div>
    );
}
