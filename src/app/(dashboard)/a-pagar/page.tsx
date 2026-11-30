import { Suspense } from "react";
import Link from "next/link";
import { Repeat } from "lucide-react";
import { BillsContent } from "@/components/bills/bills-content";

export default function APagarPage() {
    return (
        <div className="space-y-5">
            <div className="flex items-center justify-between gap-3">
                <h1 className="text-xl font-bold sm:text-2xl">A pagar</h1>
                <Link
                    href="/a-pagar/fixas"
                    className="flex items-center gap-2 rounded-xl border border-gray-300 px-3 py-2 text-sm font-medium transition hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-800"
                >
                    <Repeat className="h-4 w-4" />
                    Contas fixas
                </Link>
            </div>
            <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-gray-200 dark:bg-gray-800" />}>
                <BillsContent />
            </Suspense>
        </div>
    );
}