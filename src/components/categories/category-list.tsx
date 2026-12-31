import { connection } from "next/server";
import { Plus, Tags } from "@/components/ui/icons";
import { Collapsible } from "@/components/ui/collapsible";
import { createClient } from "@/lib/supabase/server";
import { CategoryRow } from "./category-row";
import { NewCategoryForm } from "./new-category-form";

type Category = { id: string; name: string; type: "income" | "expense"; color: string };

function Section({ title, items }: { title: string; items: Category[] }) {
  return (
    <section>
      <h2 className="flex items-center gap-2 px-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
        {title}
        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium normal-case text-gray-600 dark:bg-gray-800 dark:text-gray-400">
          {items.length}
        </span>
      </h2>
      {items.length === 0 ? (
        <p className="mt-2 rounded-3xl border border-dashed border-gray-300 p-6 text-center text-sm text-gray-500 dark:border-gray-700">
          Nenhuma categoria.
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-gray-100 overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-900">
          {items.map((c) => (
            <CategoryRow key={c.id} id={c.id} name={c.name} color={c.color} />
          ))}
        </ul>
      )}
    </section>
  );
}

export async function CategoryList() {
  await connection();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, type, color")
    .order("name");

  if (error) {
    console.error("categorias:", error.code, error.message);
    return <p className="text-sm text-red-600">Não foi possível carregar as categorias.</p>;
  }

  const categories = (data ?? []) as Category[];

  return (
    <div className="space-y-5">
      <Collapsible icon={Plus} title="Adicionar categoria" defaultOpen={categories.length === 0}>
        <NewCategoryForm />
      </Collapsible>

      {categories.length === 0 && (
        <div className="rounded-3xl border border-dashed border-gray-300 p-8 text-center dark:border-gray-700">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-brand-700 dark:bg-brand-950 dark:text-brand-400">
            <Tags className="h-6 w-6" />
          </span>
          <p className="mt-3 font-semibold">Nenhuma categoria ainda</p>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <Section title="Despesas" items={categories.filter((c) => c.type === "expense")} />
        <Section title="Receitas" items={categories.filter((c) => c.type === "income")} />
      </div>
    </div>
  );
}