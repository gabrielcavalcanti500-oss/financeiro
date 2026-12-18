import { Suspense } from "react";
import { BrandMark } from "@/components/brand/brand-mark";
import { AlertsBell } from "./alerts-bell";
import { TopbarFrame } from "./topbar-frame";
import { UserChip } from "./user-chip";

const PLACEHOLDER = <span className="h-10 w-10 animate-pulse rounded-full bg-gray-200 dark:bg-gray-800" />;

export function Topbar() {
    return (
        <TopbarFrame
            brand={<BrandMark />}
            right={
                <>
                    <Suspense fallback={PLACEHOLDER}>
                        <AlertsBell />
                    </Suspense>
                    <Suspense fallback={PLACEHOLDER}>
                        <UserChip />
                    </Suspense>
                </>
            }
        />
    );
}
