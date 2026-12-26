"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";

import {
  Search,
  SlidersHorizontal,
  Package,
  Pencil,
  Loader2,
  AlertTriangle,
  XCircle,
} from "lucide-react";

import type {
  InventoryProduct,
  InventoryFilter,
} from "@/types/inventory";

import StockAdjustmentModal from "./StockAdjustmentModal";

import StockMovementHistory from "./StockMovementHistory";

export default function InventoryTable({
  products,
}: {
  products: InventoryProduct[];
}) {
  const locale = useLocale();
  const t = useTranslations("admin.inventory");
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<InventoryFilter>("all");
  const [selectedProduct, setSelectedProduct] =
    useState<InventoryProduct | null>(null);

  const [refreshKey, setRefreshKey] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase(locale);

    return products.filter((product) => {
      const matchesSearch =
        !query ||
        product.name_fr.toLocaleLowerCase(locale).includes(query) ||
        (product.name_ar ?? "").toLocaleLowerCase(locale).includes(query) ||
        product.sku.toLowerCase().includes(query);

      const matchesFilter =
        filter === "all" ||
        (filter === "in_stock" && product.stock > product.low_stock_threshold) ||
        (filter === "low_stock" &&
          product.stock > 0 &&
          product.stock <= product.low_stock_threshold) ||
        (filter === "out_of_stock" && product.stock === 0);

      return matchesSearch && matchesFilter;
    });
  }, [products, search, filter, locale]);

  function getStockStatus(product: InventoryProduct) {
    if (product.stock === 0) {
      return {
        label: t("outOfStock"),
        className: "bg-red-500/10 text-red-400",
      };
    }

    if (product.stock <= product.low_stock_threshold) {
      return {
        label: t("lowStock"),
        className: "bg-yellow-500/10 text-yellow-400",
      };
    }

    return {
      label: t("inStock"),
      className: "bg-green-500/10 text-green-400",
    };
  }

  function handleSuccess() {
    setSelectedProduct(null);
    setRefreshKey((value) => value + 1);
    setRefreshing(true);

    router.refresh();

    window.setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  }

  return (
    <div className="space-y-7">

      {/* HEADER */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 text-xs text-gray-500">
            {t("breadcrumb")}
          </div>

          <h1 className="text-3xl font-bold text-white">
            {t("management")}
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            {t("description")}
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.refresh()}
          disabled={refreshing}
          className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-gray-300 transition hover:bg-white/10 disabled:opacity-50"
        >
          <Loader2
            size={17}
            className={refreshing ? "animate-spin" : ""}
          />
          {t("refresh")}
        </button>
      </div>

      {/* SEARCH AND FILTER */}
      <div className="flex flex-col gap-3 lg:flex-row">

        <div className="flex flex-1 items-center gap-3 rounded-xl border border-white/10 bg-[#141414] px-4 py-3 focus-within:border-orange-500/50">
          <Search size={19} className="text-gray-500" />

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("searchPlaceholder")}
            aria-label={t("searchPlaceholder")}
            className="w-full bg-transparent text-sm text-white outline-none placeholder:text-gray-500"
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label={t("clearSearch")}
              className="text-gray-500 hover:text-white"
            >
                <XCircle size={17} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#141414] px-4">
          <SlidersHorizontal size={17} className="text-gray-500" />

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as InventoryFilter)}
            className="min-w-0 flex-1 bg-transparent py-3 text-sm text-gray-300 outline-none"
          >
            <option value="all">{t("allProducts")}</option>
            <option value="in_stock">{t("inStock")}</option>
            <option value="low_stock">{t("lowStock")}</option>
            <option value="out_of_stock">{t("outOfStock")}</option>
          </select>
        </div>

      </div>

      {/* TABLE */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#141414]">

        <div className="flex items-center justify-between border-b border-white/10 p-5">
          <div>
            <h2 className="font-bold text-white">
              {t("productsStock")}
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              {t("found", { count: filteredProducts.length.toLocaleString(locale) })}
            </p>
          </div>

          <span className="rounded-lg bg-white/5 px-3 py-2 text-xs text-gray-400">
            {t("total", { count: products.length.toLocaleString(locale) })}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-start">

            <thead className="bg-white/[0.03] text-xs uppercase tracking-wider text-gray-400">
              <tr>
                <th className="px-5 py-4">{t("product")}</th>
                <th className="px-5 py-4">{t("reference")}</th>
                <th className="px-5 py-4">{t("available")}</th>
                <th className="px-5 py-4">{t("alertThreshold")}</th>
                <th className="px-5 py-4">{t("status")}</th>
                <th className="px-5 py-4 text-end">{t("action")}</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-white/5">

              {filteredProducts.map((product) => {
                const status = getStockStatus(product);

                return (
                  <tr
                    key={product.id}
                    className="transition hover:bg-white/[0.025]"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">

                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-white/5">
                          {product.image_url ? (
                            <Image
                              src={product.image_url}
                              alt={locale === "ar" ? product.name_ar || product.name_fr : product.name_fr}
                              width={48}
                              height={48}
                              unoptimized
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center">
                              <Package className="text-gray-500" size={20} />
                            </div>
                          )}
                        </div>

                        <div className="min-w-0" dir={locale === "ar" ? "rtl" : "ltr"}>
                          <p className="text-sm font-semibold text-white">
                            {locale === "ar" ? product.name_ar || product.name_fr : product.name_fr}
                          </p>

                          <p className="mt-1 text-xs text-gray-500" dir="rtl">
                            {product.name_ar ?? "—"}
                          </p>
                        </div>

                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <code dir="ltr" className="rounded-md bg-white/5 px-2 py-1 text-xs text-gray-400">
                        {product.sku}
                      </code>
                    </td>

                    <td className="px-5 py-4">
                      <span className={`text-lg font-bold ${
                        product.stock === 0
                          ? "text-red-400"
                          : product.stock <= product.low_stock_threshold
                            ? "text-yellow-400"
                            : "text-white"
                      }`}>
                        {product.stock.toLocaleString(locale)}
                      </span>

                      <span className="ms-2 text-xs text-gray-500">
                        {t("units")}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-400">
                      {product.low_stock_threshold.toLocaleString(locale)}
                    </td>

                    <td className="px-5 py-4">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${status.className}`}>
                        {product.stock === 0 ? (
                          <XCircle size={13} />
                        ) : product.stock <= product.low_stock_threshold ? (
                          <AlertTriangle size={13} />
                        ) : (
                          <span>●</span>
                        )}

                        {status.label}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => setSelectedProduct(product)}
                          className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-gray-300 transition hover:border-orange-500/50 hover:text-orange-400"
                        >
                          <Pencil size={14} />
                          {t("adjust")}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

            </tbody>
          </table>
        </div>

        {filteredProducts.length === 0 && (
          <div className="py-16 text-center">
            <Package size={35} className="mx-auto text-gray-600" />

            <h3 className="mt-4 font-semibold text-white">
              {t("empty")}
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              {t("emptyHint")}
            </p>
          </div>
        )}

      </div>

      {/* MOVEMENT HISTORY */}
      <StockMovementHistory
        products={products}
        refreshKey={refreshKey}
      />

      {/* ADJUSTMENT MODAL */}
      {selectedProduct && (
        <StockAdjustmentModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onSuccess={handleSuccess}
        />
      )}

    </div>
  );
}