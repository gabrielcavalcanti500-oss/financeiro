import { Suspense } from "react";
import { DashboardContent } from "@/components/dashboard/dashboard-content";

function DashboardSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="flex items-center gap-4">
        <div className="h-14 w-14 rounded-full bg-emerald-100 dark:bg-gray-800 sm:h-16 sm:w-16" />
        <div className="space-y-2">
          <div className="h-8 w-60 rounded-2xl bg-gray-200 dark:bg-gray-800" />
          <div className="h-4 w-72 rounded-xl bg-gray-200/70 dark:bg-gray-800/70" />
        </div>
      </div>
      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-5 xl:grid-cols-[minmax(0,1fr)_25rem] xl:gap-6">
        <div className="space-y-5 xl:space-y-6">
          <div className="h-52 rounded-3xl bg-gray-200 dark:bg-gray-800" />
          <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:gap-6">
            <div className="h-36 rounded-3xl bg-gray-200 dark:bg-gray-800" />
            <div className="h-36 rounded-3xl bg-gray-200 dark:bg-gray-800" />
          </div>
          <div className="h-80 rounded-3xl bg-gray-200 dark:bg-gray-800" />
        </div>
        <div className="space-y-5 xl:space-y-6">
          <div className="h-56 rounded-3xl bg-gray-200 dark:bg-gray-800" />
          <div className="h-48 rounded-3xl bg-gray-200 dark:bg-gray-800" />
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
