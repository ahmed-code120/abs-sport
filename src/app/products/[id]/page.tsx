import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getLocale, getTranslations } from "next-intl/server";
import StoreHeader from "@/components/store/StoreHeader";
import StoreFooter from "@/components/store/StoreFooter";
import AddToCartButton from "@/components/store/cart/AddToCartButton";

export default async function ProductDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const locale = await getLocale();
  const t = await getTranslations("store.products");
  const supabase = await createClient();
  const { data: product } = await supabase
    .from("products")
    .select("id,name_ar,name_fr,description_ar,description_fr,price,image_url,stock,is_active,sku")
    .eq("id", id)
    .eq("is_active", true)
    .maybeSingle();

  if (!product) notFound();
  const productName = locale === "ar" ? product.name_ar || product.name_fr : product.name_fr;
  const productDescription = locale === "ar"
    ? product.description_ar || product.description_fr
    : product.description_fr || product.description_ar;
  const formattedPrice = Number(product.price).toLocaleString(locale, {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  });

  return (
    <div className="min-h-screen bg-[#fafafa] text-zinc-900">
      <StoreHeader />
      <main className="mx-auto grid max-w-6xl gap-7 px-4 py-8 sm:px-5 sm:py-12 md:grid-cols-2 md:gap-10 md:px-8">
        <div className="relative aspect-square overflow-hidden rounded-3xl bg-zinc-100">
          {product.image_url ? (
            <Image
              src={product.image_url}
              alt={productName}
              fill
              priority
              sizes="(max-width:768px) 100vw,50vw"
              unoptimized
              className="object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-6xl font-black text-zinc-300">
              ABS
            </div>
          )}
        </div>
        <div className="flex flex-col justify-center">
          <Link href="/products" className="text-sm font-bold text-orange-700">
            <span data-directional="true">←</span> {t("back")}
          </Link>
          <p className="mt-6 text-xs font-bold uppercase tracking-[.2em] text-orange-700 sm:mt-8">
            ABS SPORT / {t("product")}
          </p>
          <h1 className="mt-3 text-3xl font-black sm:text-4xl">
            {productName}
          </h1>
          <p className="mt-4 text-2xl font-black text-orange-700">
            {formattedPrice} TND
          </p>
          <p className="mt-5 whitespace-pre-line leading-7 text-zinc-600">
            {productDescription || t("defaultDescription")}
          </p>
          <p className="mt-5 text-sm font-semibold">
            {product.stock > 0
              ? t("inStock", { count: product.stock.toLocaleString(locale) })
              : t("outOfStock")}
          </p>
          <div className="mt-6 w-full max-w-sm">
            <AddToCartButton
              product={{
                id: product.id,
                name_fr: product.name_fr,
                name_ar: product.name_ar,
                price: Number(product.price),
                image_url: product.image_url,
                stock: product.stock,
              }}
            />
          </div>
          <p className="mt-5 text-xs text-zinc-400">
            {t("reference", { sku: product.sku })}
          </p>
        </div>
      </main>
      <StoreFooter />
    </div>
  );
}
