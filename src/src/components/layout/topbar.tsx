import { Suspense } from "react";
import { BrandMark } from "@/components/brand/brand-mark";
import { AlertsBell } from "./alerts-bell";
import { UserChip } from "./user-chip";

const PLACEHOLDER = <span className="h-10 w-10 animate-pulse rounded-full bg-gray-200 dark:bg-gray-800" />;

export function Topbar() {
    return (
        <header className="sticky top-0 z-10 bg-gray-50/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl dark:bg-gray-950/80">
            <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 md:justify-end md:px-8">
                <BrandMark className="md:hidden" />

                <div className="flex items-center gap-2">
                    <Suspense fallback={PLACEHOLDER}>
                        <AlertsBell />
                    </Suspense>
                    <Suspense fallback={PLACEHOLDER}>
                        <UserChip />
                    </Suspense>
                </div>
            </div>
        </header>
    );
}