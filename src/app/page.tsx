import Link from "next/link";
import { ArrowRight, Dumbbell, ShieldCheck, Truck, Zap } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import StoreHeader from "@/components/store/StoreHeader";
import ProductCard from "@/components/store/ProductCard";
import StoreFooter from "@/components/store/StoreFooter";

export const revalidate = 60;

type StorefrontSettings = {
  store_description_fr: string | null;
};

export default async function Home() {
  const supabase = await createClient();
  const [{ data: products }, { data: categories }, { data: settingsResult }] =
    await Promise.all([
      supabase
        .from("products")
        .select("id,name_ar,name_fr,price,image_url,stock,is_active,category_id")
        .eq("is_active", true)
        .gt("stock", 0)
        .order("created_at", { ascending: false })
        .limit(8),
      supabase
        .from("categories")
        .select("id,name_ar,name_fr,slug,image_url")
        .eq("is_active", true)
        .limit(6),
      supabase.rpc("get_public_storefront_settings").maybeSingle(),
    ]);
  const settings = settingsResult as StorefrontSettings | null;

  return (
    <div className="min-h-screen bg-[#fafafa] text-zinc-950">
      <StoreHeader />
      <main>
        <section className="relative overflow-hidden bg-[#101923] text-white">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_35%,rgba(249,115,22,.24),transparent_38%)]" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 py-14 sm:py-20 md:grid-cols-2 md:px-8 md:py-28">
            <div>
              <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-orange-400/30 bg-orange-400/10 px-4 py-2 text-xs font-bold uppercase tracking-[.18em] text-orange-300">
                <Zap size={14} />
                Le sport, avec intention
              </p>
              <h1 className="max-w-xl text-4xl font-black leading-[1.08] tracking-tight sm:text-5xl md:text-7xl">
                DÉPASSEZ-VOUS. <span className="text-orange-500">CHAQUE JOUR.</span>
              </h1>
              <p className="mt-6 max-w-lg text-base leading-7 text-zinc-300">
                {settings?.store_description_fr ||
                  "Des essentiels de sport sélectionnés pour accompagner chacun de vos mouvements."}
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/products"
                  className="inline-flex min-h-12 items-center justify-center gap-3 rounded-xl bg-orange-500 px-6 py-4 text-sm font-black text-white transition hover:bg-orange-400"
                >
                  Découvrir la collection <ArrowRight size={17} />
                </Link>
                <Link
                  href="/track"
                  className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/20 px-6 py-4 text-sm font-bold transition hover:bg-white/10"
                >
                  Suivre ma commande
                </Link>
              </div>
              <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-[10px] font-semibold tracking-[.14em] text-zinc-400 sm:mt-12 sm:gap-8 sm:text-xs">
                <span>01 / PERFORMANCE</span>
                <span>02 / QUALITÉ</span>
                <span>03 / ENGAGEMENT</span>
              </div>
            </div>
            <div className="relative mx-auto aspect-[4/3] w-full max-w-md overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-slate-700 to-[#080c11] md:aspect-[4/5]">
              <div className="absolute inset-0 flex items-center justify-center">
                <Dumbbell
                  className="h-36 w-36 text-orange-500/80 sm:h-48 sm:w-48"
                  strokeWidth={1}
                />
              </div>
              <div className="absolute bottom-4 left-4 right-4 rounded-2xl border border-white/10 bg-black/50 p-4 backdrop-blur sm:bottom-5 sm:left-5 sm:right-5 sm:p-5">
                <p className="text-xs font-bold uppercase tracking-[.2em] text-orange-400">
                  ABS SPORT
                </p>
                <p className="mt-2 text-xl font-black sm:text-2xl">
                  BOUGEZ AVEC ENVIE.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-14 md:px-8 md:py-16">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.2em] text-orange-600">
                À découvrir
              </p>
              <h2 className="mt-2 text-2xl font-black sm:text-3xl">
                Nos catégories
              </h2>
            </div>
            <Link
              href="/products"
              className="shrink-0 text-xs font-bold text-orange-600 sm:text-sm"
            >
              Tous les produits <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
            {(categories || []).map((category) => (
              <Link
                key={category.id}
                href={`/products?category=${category.id}`}
                className="group flex min-h-28 items-end justify-between rounded-2xl border border-zinc-200 bg-white p-4 transition hover:-translate-y-1 hover:border-orange-300 hover:shadow-lg sm:min-h-32 sm:p-5"
              >
                <span className="text-base font-black sm:text-lg">
                  {category.name_fr}
                </span>
                <ArrowRight className="shrink-0 text-orange-500 transition group-hover:translate-x-1" />
              </Link>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 pb-14 md:px-8 md:pb-20">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.2em] text-orange-600">
                Notre sélection
              </p>
              <h2 className="mt-2 text-2xl font-black sm:text-3xl">
                Produits à découvrir
              </h2>
            </div>
            <Link
              href="/products"
              className="shrink-0 text-xs font-bold text-orange-600 sm:text-sm"
            >
              Voir la boutique <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {(products || []).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
          {!products?.length && (
            <p className="rounded-2xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500 sm:p-12">
              De nouveaux produits arrivent bientôt.
            </p>
          )}
        </section>

        <section className="bg-zinc-100">
          <div className="mx-auto grid max-w-7xl gap-7 px-5 py-10 sm:gap-8 sm:py-12 md:grid-cols-3 md:px-8">
            {[
              {
                icon: Truck,
                title: "Livraison fiable",
                description: "Votre commande livrée à l’adresse indiquée.",
              },
              {
                icon: ShieldCheck,
                title: "Sélection de qualité",
                description: "Des essentiels choisis avec soin.",
              },
              {
                icon: Zap,
                title: "Prêts à bouger",
                description: "Des équipements à la hauteur de vos objectifs.",
              },
            ].map((item) => (
              <div key={item.title} className="flex gap-4">
                <item.icon className="shrink-0 text-orange-600" size={25} />
                <div>
                  <h3 className="font-black">{item.title}</h3>
                  <p className="mt-1 text-sm text-zinc-500">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
      <StoreFooter />
    </div>
  );
}
