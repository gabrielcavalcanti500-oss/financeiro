import { Suspense } from "react";
import Link from "next/link";
import { CalendarClock, Repeat } from "@/components/ui/icons";
import { BillsContent } from "@/components/bills/bills-content";

function BillsSkeleton() {
    return (
        <div className="animate-pulse space-y-6">
            <div className="h-56 rounded-3xl bg-emerald-100/70 dark:bg-gray-800" />
            <div className="space-y-2">
                <div className="h-6 w-44 rounded-full bg-gray-200/80 dark:bg-gray-800" />
                <div className="h-64 rounded-3xl bg-gray-200/80 dark:bg-gray-800" />
            </div>
        </div>
    );
}

export default function APagarPage() {
    return (
        <div className="mx-auto max-w-5xl space-y-5 sm:space-y-6">
            <header className="animate-fade-up flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-emerald-400 via-emerald-500 to-teal-600 text-white shadow-[0_12px_25px_-12px_rgba(5,150,105,0.75)] sm:h-14 sm:w-14">
                        <CalendarClock className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={2.1} />
                    </span>
                    <div className="min-w-0">
                        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                            A pagar
                        </h1>
                        <p className="mt-0.5 text-sm text-slate-500 dark:text-gray-400">
                            Contas, faturas e receitas previstas.
                        </p>
                    </div>
                </div>
                <Link
                    href="/a-pagar/fixas"
                    className="inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/90 px-4 py-2.5 text-sm font-semibold text-emerald-700 shadow-[0_10px_28px_-18px_rgba(15,50,95,0.45)] backdrop-blur transition hover:bg-white hover:text-emerald-800 active:scale-95 dark:border-gray-800 dark:bg-gray-900/90 dark:text-emerald-400 dark:hover:bg-gray-800 dark:hover:text-emerald-300"
                >
                    <Repeat className="h-4 w-4" />
                    Contas fixas
                </Link>
            </header>
            <Suspense fallback={<BillsSkeleton />}>
                <BillsContent />
            </Suspense>
        </div>
    );
}
