import { Suspense } from "react";
import { SettingsContent } from "@/components/settings/settings-content";

export default function ConfiguracoesPage() {
  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold sm:text-2xl">Ajustes</h1>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-3xl bg-gray-200 dark:bg-gray-800" />}>
        <SettingsContent />
      </Suspense>
    </div>
  );
}