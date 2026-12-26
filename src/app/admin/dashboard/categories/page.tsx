import { createClient } from "@/lib/supabase/server";

import CategoryTable from "@/components/admin/categories/CategoryTable";
import type { Category } from "@/components/admin/categories/CategoryForm";
import { getTranslations } from "next-intl/server";

export default async function CategoriesPage() {
  const t = await getTranslations("admin.categories");
  const supabase = await createClient();

  const {
    data: categories,
    error,
  } = await supabase
    .from("categories")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Categories query failed:", error.code);
    return (
      <div className="mx-auto max-w-7xl p-6 md:p-8">
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-5">
          <h2 className="font-bold text-red-400">
            {t("loadError")}
          </h2>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0b0b] px-5 py-8 text-white md:px-8 lg:px-10">
      <CategoryTable
        categories={(categories ?? []) as Category[]}
      />
    </div>
  );
}