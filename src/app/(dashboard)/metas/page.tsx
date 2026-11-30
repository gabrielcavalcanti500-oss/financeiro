import { Suspense } from "react";
import { GoalsContent } from "@/components/goals/goals-content";

export default function MetasPage() {
    return (
        <div className="space-y-5">
            <h1 className="text-xl font-bold sm:text-2xl">Metas</h1>
            <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-gray-200 dark:bg-gray-800" />}>
                <GoalsContent />
            </Suspense>
        </div>
    );
}