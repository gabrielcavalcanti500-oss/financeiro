import { Suspense } from "react";
import { CategoryList } from "@/components/categories/category-list";

export default function CategoriasPage() {
  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold sm:text-2xl">Categorias</h1>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-3xl bg-gray-200 dark:bg-gray-800" />}>
        <CategoryList />
      </Suspense>
    </div>
  );
}