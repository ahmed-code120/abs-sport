import ProductsManager from "@/components/admin/products/ProductsManager";
import { createClient } from "@/lib/supabase/server";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    success?: string;
    error?: string;
  }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const search = params.q?.trim().replace(/[,%()]/g, "").slice(0, 60);

  let productQuery = supabase
    .from("products")
    .select(
      "id,category_id,name_ar,name_fr,description_ar,description_fr,sku,price,stock,low_stock_threshold,image_url,is_active,created_at",
    )
    .order("created_at", { ascending: false });

  if (search) {
    productQuery = productQuery.or(
      `name_fr.ilike.%${search}%,sku.ilike.%${search}%`,
    );
  }

  const [
    { data: products, error: productsError },
    { data: categories, error: categoriesError },
  ] = await Promise.all([
    productQuery,
    supabase
      .from("categories")
      .select("id,name_ar,name_fr")
      .order("name_fr"),
  ]);

  if (productsError) {
    console.error("Products query failed:", productsError.code);
  }
  if (categoriesError) {
    console.error("Product categories query failed:", categoriesError.code);
  }

  return (
    <ProductsManager
      products={products ?? []}
      categories={categories ?? []}
      error={productsError || categoriesError ? "load_failed" : null}
      success={params.success ?? null}
      notice={params.error ?? null}
      query={params.q ?? ""}
    />
  );
}
