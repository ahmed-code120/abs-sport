"use client";

import { useState } from "react";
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

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const parsedQuantity = Number(quantity);

    if (
      !Number.isSafeInteger(parsedQuantity) ||
      parsedQuantity < 0 ||
      parsedQuantity > 1000000
    ) {
      setError("Saisissez une quantité valide.");
      return;
    }

    if (mode !== "set" && parsedQuantity === 0) {
      setError("La quantité doit être supérieure à zéro.");
      return;
    }

    if (mode === "remove" && parsedQuantity > product.stock) {
      setError("La quantité demandée dépasse le stock disponible.");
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
      setError(
        err instanceof Error
          ? err.message
          : "La mise à jour du stock a échoué."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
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
            <h2 className="text-lg font-bold text-white">
              Ajuster le stock
            </h2>

            <p className="mt-1 text-xs text-gray-400">
              Mettre à jour le stock du produit
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg p-2 text-gray-400 hover:bg-white/10 hover:text-white"
            aria-label="Fermer la fenêtre"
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
                    alt={product.name_fr}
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
                  {product.name_fr}
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  SKU: {product.sku}
                </p>
              </div>

              <div className="text-right">
                <p className="text-xl font-bold text-orange-400">
                  {product.stock}
                </p>

                <p className="text-xs text-gray-500">
                  Stock actuel
                </p>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-300">
              Type d’ajustement
            </label>

            <div className="grid grid-cols-3 gap-2">
              {([
                ["add", "Ajouter"],
                ["remove", "Retirer"],
                ["set", "Définir"],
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
              {mode === "set" ? "Nouvelle quantité en stock" : "Quantité"}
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
              Stock estimé après l’ajustement
            </p>

            <p className="mt-2 text-2xl font-bold text-orange-400">
              {Math.max(
                0,
                mode === "add"
                  ? product.stock + (Number(quantity) || 0)
                  : mode === "remove"
                    ? product.stock - (Number(quantity) || 0)
                    : Number(quantity) || 0
              )}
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
              Annuler
            </button>

            <button
              type="submit"
              disabled={loading}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-orange-500 py-3 text-sm font-bold text-black transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Traitement…
                </>
              ) : (
                "Confirmer l’ajustement"
              )}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}