"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { X, Boxes, Loader2 } from "lucide-react";

import type {
  InventoryProduct,
  StockAdjustmentMode,
} from "@/types/inventory";

import { adjustStock } from "@/app/admin/dashboard/inventory/actions";

type Props = {
  product: InventoryProduct;
  onClose: () => void;
  onSuccess: () => void;
};

export default function StockAdjustmentModal({
  product,
  onClose,
  onSuccess,
}: Props) {
  const [mode, setMode] = useState<StockAdjustmentMode>("add");
  const [quantity, setQuantity] = useState("1");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const locale = useLocale();
  const t = useTranslations("admin.inventory");
  const common = useTranslations("common");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const parsedQuantity = Number(quantity);

    if (
      !Number.isSafeInteger(parsedQuantity) ||
      parsedQuantity < 0 ||
      parsedQuantity > 1000000
    ) {
      setError(t("invalidQuantity"));
      return;
    }

    if (mode !== "set" && parsedQuantity === 0) {
      setError(t("greaterThanZero"));
      return;
    }

    if (mode === "remove" && parsedQuantity > product.stock) {
      setError(t("tooMuch"));
      return;
    }

    setLoading(true);
    setError("");

    try {
      await adjustStock({
        productId: product.id,
        mode,
        quantity: parsedQuantity,
      });

      onSuccess();
    } catch (err) {
      const code = err instanceof Error ? err.message : "";
      const errorKeys: Record<string, string> = {
        unauthenticated: "authenticated",
        invalid_adjustment: "invalidAdjustment",
        stock_update_failed: "updateFailed",
      };
      setError(t(errorKeys[code] ?? "updateFailed"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="stock-adjustment-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !loading) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#151515] shadow-2xl">

        <div className="flex items-center justify-between border-b border-white/10 p-5">
          <div>
            <h2 id="stock-adjustment-title" className="text-lg font-bold text-white">
              {t("adjustTitle")}
            </h2>

            <p className="mt-1 text-xs text-gray-400">
              {t("updateProduct")}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg p-2 text-gray-400 hover:bg-white/10 hover:text-white"
            aria-label={t("closeDialog")}
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5">

          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-lg bg-white/5">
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
                  <Boxes className="text-gray-500" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-white">
                  {locale === "ar" ? product.name_ar || product.name_fr : product.name_fr}
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  SKU: {product.sku}
                </p>
              </div>

              <div className="text-end">
                <p className="text-xl font-bold text-orange-400">
                  {product.stock.toLocaleString(locale)}
                </p>

                <p className="text-xs text-gray-500">
                  {t("currentStock")}
                </p>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-300">
              {t("adjustmentType")}
            </label>

            <div className="grid grid-cols-3 gap-2">
              {([
                ["add", t("add")],
                ["remove", t("remove")],
                ["set", t("set")],
              ] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setMode(value);
                    setError("");
                    setQuantity(value === "set" ? String(product.stock) : "1");
                  }}
                  className={`rounded-lg border px-2 py-3 text-xs font-semibold transition ${
                    mode === value
                      ? "border-orange-500 bg-orange-500/10 text-orange-400"
                      : "border-white/10 bg-white/[0.03] text-gray-400 hover:bg-white/10"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="stock-quantity"
              className="mb-2 block text-sm font-medium text-gray-300"
            >
              {mode === "set" ? t("newQuantity") : t("quantity")}
            </label>

            <input
              id="stock-quantity"
              type="number"
              min={mode === "set" ? 0 : 1}
              max={1000000}
              step={1}
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#0b0b0b] px-4 py-3 text-white outline-none focus:border-orange-500"
            />
          </div>

          <div className="rounded-xl bg-white/[0.04] p-4">
            <p className="text-xs text-gray-400">
              {t("estimated")}
            </p>

            <p className="mt-2 text-2xl font-bold text-orange-400">
              {Math.max(
                0,
                mode === "add"
                  ? product.stock + (Number(quantity) || 0)
                  : mode === "remove"
                    ? product.stock - (Number(quantity) || 0)
                    : Number(quantity) || 0
              ).toLocaleString(locale)}
            </p>
          </div>

          {error && (
            <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
              {error}
            </div>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              disabled={loading}
              onClick={onClose}
              className="flex-1 rounded-xl border border-white/10 py-3 text-sm font-semibold text-gray-300 hover:bg-white/5"
            >
              {common("cancel")}
            </button>

            <button
              type="submit"
              disabled={loading}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-orange-500 py-3 text-sm font-bold text-black transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  {t("processing")}
                </>
              ) : (
                t("confirm")
              )}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}