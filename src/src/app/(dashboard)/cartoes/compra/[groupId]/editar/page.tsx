import { Suspense } from "react";
import { EditCardPurchaseContent } from "@/components/cards/edit-card-purchase-content";

// Página privada e dinâmica (depende do login e do id da compra): sem pré-geração no build.
export const instant = false;

export default function EditarCompraPage({
    params,
}: {
    params: Promise<{ groupId: string }>;
}) {
    return (
        <div className="space-y-5">
            <h1 className="text-xl font-bold sm:text-2xl">Editar compra no cartão</h1>
            <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-gray-200 dark:bg-gray-800" />}>
                <EditCardPurchaseContent params={params} />
            </Suspense>
        </div>
    );
}