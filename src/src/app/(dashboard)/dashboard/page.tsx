import { Suspense } from "react";
import { DashboardContent } from "@/components/dashboard/dashboard-content";

function DashboardSkeleton() {
  return (
    <div className="animate-pulse space-y-5">
      <div className="h-14 w-64 rounded-2xl bg-gray-200 dark:bg-gray-800" />
      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-6">
        <div className="space-y-5">
          <div className="h-52 rounded-3xl bg-gray-200 dark:bg-gray-800" />
          <div className="grid grid-cols-2 gap-3 sm:gap-5">
            <div className="h-36 rounded-3xl bg-gray-200 dark:bg-gray-800" />
            <div className="h-36 rounded-3xl bg-gray-200 dark:bg-gray-800" />
          </div>
          <div className="h-80 rounded-3xl bg-gray-200 dark:bg-gray-800" />
        </div>
        <div className="space-y-5">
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