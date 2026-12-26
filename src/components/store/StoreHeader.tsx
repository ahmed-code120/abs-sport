"use client";

import Link from "next/link";
import { useState } from "react";
import { Dumbbell, Menu, Search, ShoppingBag, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCart } from "@/components/store/cart/CartProvider";
import LocaleSwitcher from "@/components/LocaleSwitcher";

export default function StoreHeader() {
  const t = useTranslations("store.nav");
  const common = useTranslations("common");
  const { count } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/95 text-zinc-900 backdrop-blur">
      <div className="relative mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-5 md:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <Dumbbell className="text-orange-600" />
          <span className="text-lg font-black tracking-tight">
            ABS <span className="text-orange-600">SPORT</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-8 text-sm font-bold md:flex">
          <Link href="/products" className="transition hover:text-orange-600">
            {t("shop")}
          </Link>
          <Link href="/track" className="transition hover:text-orange-600">
            {t("tracking")}
          </Link>
        </nav>

        <div className="flex shrink-0 items-center gap-1">
          <Link
            href="/products"
            aria-label={t("searchProducts")}
            title={t("search")}
            className="hidden rounded-xl p-2 transition hover:bg-zinc-100 sm:inline-flex"
          >
            <Search size={19} />
          </Link>
          <Link
            href="/cart"
            aria-label={t("cart")}
            title={t("cart")}
            className="relative rounded-xl p-2 transition hover:bg-zinc-100"
          >
            <ShoppingBag size={20} />
            {count > 0 && (
              <span className="absolute -end-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-500 px-1 text-[10px] font-black text-white">
                {count}
              </span>
            )}
          </Link>
          <LocaleSwitcher className="hidden sm:flex" />
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? t("closeMenu") : t("openMenu")}
            className="rounded-xl p-2 transition hover:bg-zinc-100 md:hidden"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {menuOpen && (
          <nav className="absolute inset-x-0 top-full flex flex-col gap-1 border-b border-zinc-200 bg-white p-3 shadow-lg md:hidden">
            <div className="flex items-center justify-between px-3 py-2 sm:hidden">
              <span className="text-sm font-semibold">{common("language")}</span>
              <LocaleSwitcher id="mobile-locale-switcher" />
            </div>
            <Link
              href="/products"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-3 text-sm font-bold hover:bg-zinc-50 sm:hidden"
            >
              {t("search")}
            </Link>
            <Link
              href="/products"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-3 text-sm font-bold hover:bg-zinc-50"
            >
              {t("shop")}
            </Link>
            <Link
              href="/track"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-3 text-sm font-bold hover:bg-zinc-50"
            >
              {t("tracking")}
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}
