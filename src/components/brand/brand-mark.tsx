import { Wallet } from "lucide-react";
import { APP_NAME } from "@/lib/brand";

export function BrandMark({ className = "", onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-emerald-400 to-green-600 text-white shadow-lg shadow-emerald-950/25">
        <Wallet className="h-5 w-5" strokeWidth={2.2} />
      </div>
      <span className={`text-lg font-bold tracking-tight ${onDark ? "text-white" : "text-slate-900 dark:text-gray-50"}`}>
        {APP_NAME}
      </span>
    </div>
  );
}
