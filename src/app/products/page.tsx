import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getLocale, getTranslations } from "next-intl/server";
import StoreHeader from "@/components/store/StoreHeader";
import StoreFooter from "@/components/store/StoreFooter";
import ProductCard from "@/components/store/ProductCard";

export const metadata: Metadata = { title: "Boutique" };
export const revalidate = 60;

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const params = await searchParams;
  const locale = await getLocale();
  const t = await getTranslations("store.products");
  const common = await getTranslations("common");
  const supabase = await createClient();
  let query = supabase
    .from("products")
    .select("id,name_ar,name_fr,price,image_url,stock,is_active,category_id")
    .eq("is_active", true)
    .gt("stock", 0)
    .order("created_at", { ascending: false });

  if (params.q?.trim()) {
    query = query.ilike(
      locale === "ar" ? "name_ar" : "name_fr",
      `%${params.q.trim().slice(0, 60)}%`,
    );
  }
  if (params.category) query = query.eq("category_id", params.category);

  const [{ data: products }, { data: categories }] = await Promise.all([
    query,
    supabase
      .from("categories")
      .select("id,name_fr,name_ar")
      .eq("is_active", true)
      .order("name_fr"),
  ]);

  return (
    <div className="min-h-screen bg-[#fafafa] text-zinc-900">
      <StoreHeader />
      <main className="mx-auto max-w-7xl px-4 py-9 sm:px-5 sm:py-12 md:px-8">
        <p className="text-xs font-bold uppercase tracking-[.2em] text-orange-700">{t("collection")}</p>
        <div className="mt-2 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-3xl font-black sm:text-4xl">{t("shop")}</h1>
            <p className="mt-2 text-sm text-zinc-500">
              {t("description")}
            </p>
          </div>
          <form className="flex w-full gap-2 sm:w-auto">
            {params.category && (
              <input type="hidden" name="category" value={params.category} />
            )}
            <label htmlFor="product-search" className="sr-only">
              {t("searchPlaceholder")}
            </label>
            <input
              id="product-search"
              name="q"
              defaultValue={params.q}
              placeholder={t("searchPlaceholder")}
              className="min-w-0 flex-1 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-orange-500 sm:w-64 sm:flex-none"
            />
            <button className="shrink-0 rounded-xl bg-[#101923] px-4 text-sm font-bold text-white transition hover:bg-orange-600 sm:px-5">
              {common("search")}
            </button>
          </form>
        </div>

        <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
          <Link
            href="/products"
            className={`shrink-0 rounded-full border px-4 py-2 text-xs font-bold ${
              !params.category
                ? "border-orange-500 bg-orange-50 text-orange-800"
                : "border-zinc-200 bg-white"
            }`}
          >
            {t("allCategories")}
          </Link>
          {(categories || []).map((category) => (
            <Link
              key={category.id}
              href={`/products?category=${category.id}`}
              className={`shrink-0 rounded-full border px-4 py-2 text-xs font-bold ${
                params.category === category.id
                  ? "border-orange-500 bg-orange-50 text-orange-800"
                  : "border-zinc-200 bg-white"
              }`}
            >
              {locale === "ar" ? category.name_ar || category.name_fr : category.name_fr}
            </Link>
          ))}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {(products || []).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
        {!products?.length && (
          <div className="mt-8 rounded-2xl border border-dashed border-zinc-300 p-10 text-center text-sm text-zinc-500 sm:mt-12 sm:p-16">
            {t("empty")}
          </div>
        )}
      </main>
      <StoreFooter />
    </div>
  );
}
