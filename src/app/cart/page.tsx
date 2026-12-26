"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useCart } from "@/components/store/cart/CartProvider";
import StoreHeader from "@/components/store/StoreHeader";
import StoreFooter from "@/components/store/StoreFooter";

export default function CartPage() {
  const locale = useLocale();
  const t = useTranslations("store.cart");
  const formatMoney = (value: number) =>
    `${value.toLocaleString(locale, { minimumFractionDigits: 3, maximumFractionDigits: 3 })} TND`;
  const productName = (nameFr: string, nameAr: string) =>
    locale === "ar" ? nameAr || nameFr : nameFr;
  const { items, subtotal, setQuantity, remove } = useCart();

  return (
    <div className="min-h-screen bg-[#fafafa] text-zinc-900">
      <StoreHeader />
      <main className="mx-auto max-w-6xl px-4 py-9 sm:px-5 sm:py-12 md:px-8">
        <p className="text-xs font-bold uppercase tracking-[.2em] text-orange-700">
          {t("selection")}
        </p>
        <h1 className="mt-2 text-3xl font-black sm:text-4xl">{t("title")}</h1>

        {!items.length ? (
          <div className="mt-8 rounded-3xl border border-dashed border-zinc-300 bg-white p-8 text-center sm:mt-10 sm:p-16">
            <ShoppingBag className="mx-auto text-zinc-300" size={42} />
            <h2 className="mt-4 text-xl font-black">{t("empty")}</h2>
            <p className="mt-2 text-sm text-zinc-500">
              {t("emptyDescription")}
            </p>
            <Link
              href="/products"
              className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-orange-500 px-6 py-3 font-bold text-white"
            >
              {t("discover")}
            </Link>
          </div>
        ) : (
          <div className="mt-7 grid gap-6 lg:mt-9 lg:grid-cols-[1fr_340px] lg:gap-8">
            <div className="space-y-3 sm:space-y-4">
              {items.map(({ product, quantity }) => (
                <article
                  key={product.id}
                  className="flex min-w-0 gap-3 rounded-2xl border border-zinc-200 bg-white p-3 sm:gap-4 sm:p-4"
                >
                  {product.image_url ? (
                    <Image
                      src={product.image_url}
                      alt={productName(product.name_fr, product.name_ar)}
                      width={96}
                      height={96}
                      unoptimized
                      className="h-20 w-20 shrink-0 rounded-xl object-cover sm:h-24 sm:w-24"
                    />
                  ) : (
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-zinc-100 font-black text-zinc-300 sm:h-24 sm:w-24">
                      ABS
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <h2 className="line-clamp-2 text-sm font-black sm:text-base">
                      {productName(product.name_fr, product.name_ar)}
                    </h2>
                    <p className="mt-1 text-sm font-bold text-orange-700">
                      {formatMoney(product.price)}
                    </p>
                    <div className="mt-3 flex items-center gap-2">
                      <button
                        onClick={() => setQuantity(product.id, quantity - 1)}
                        aria-label={t("decrease", { product: productName(product.name_fr, product.name_ar) })}
                        className="flex h-9 w-9 items-center justify-center rounded-lg border"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="w-6 text-center text-sm font-bold">
                        {quantity.toLocaleString(locale)}
                      </span>
                      <button
                        onClick={() => setQuantity(product.id, quantity + 1)}
                        aria-label={t("increase", { product: productName(product.name_fr, product.name_ar) })}
                        className="flex h-9 w-9 items-center justify-center rounded-lg border"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                  <button
                    onClick={() => remove(product.id)}
                    aria-label={t("remove", { product: productName(product.name_fr, product.name_ar) })}
                    className="flex h-9 w-9 shrink-0 items-center justify-center self-start rounded-lg text-zinc-400 hover:bg-red-50 hover:text-red-500"
                  >
                    <Trash2 size={18} />
                  </button>
                </article>
              ))}
            </div>

            <aside className="h-fit rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 lg:sticky lg:top-24">
              <h2 className="text-lg font-black">{t("summary")}</h2>
              <div className="mt-5 flex justify-between text-sm">
                <span className="text-zinc-500">{t("subtotal")}</span>
                <b>{formatMoney(subtotal)}</b>
              </div>
              <div className="mt-3 flex flex-wrap justify-between gap-2 text-sm">
                <span className="text-zinc-500">{t("delivery")}</span>
                <span className="text-end text-zinc-500">
                  {t("deliveryLater")}
                </span>
              </div>
              <div className="my-5 border-t" />
              <div className="flex justify-between text-lg font-black">
                <span>{t("itemsTotal")}</span>
                <span>{formatMoney(subtotal)}</span>
              </div>
              <Link
                href="/checkout"
                className="mt-6 flex min-h-12 items-center justify-center gap-2 rounded-xl bg-orange-500 py-4 font-black text-white transition hover:bg-orange-600"
              >
                {t("continue")} <ArrowRight data-directional="true" size={17} />
              </Link>
              <Link
                href="/products"
                className="mt-4 block text-center text-sm font-bold text-zinc-500"
              >
                {t("continueShopping")}
              </Link>
            </aside>
          </div>
        )}
      </main>
      <StoreFooter />
    </div>
  );
}
