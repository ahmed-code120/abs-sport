"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";

import {
  ArrowDownCircle,
  ArrowUpCircle,
  History,
  Loader2,
} from "lucide-react";

import { getStockMovements } from "@/app/admin/dashboard/inventory/actions";

import type {
  InventoryProduct,
  StockMovement,
} from "@/types/inventory";

type Props = {
  products: InventoryProduct[];
  refreshKey: number;
};

export default function StockMovementHistory({
  products,
  refreshKey,
}: Props) {
  const locale = useLocale();
  const t = useTranslations("admin.inventory");
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadHistory() {
      setLoading(true);
      setError("");

      try {
        const data = await getStockMovements(
          filter === "all" ? undefined : filter
        );

        if (active) {
          setMovements(data);
        }
      } catch (err) {
        if (active) {
          const code = err instanceof Error ? err.message : "";
          const errorKeys: Record<string, string> = {
            unauthenticated: "authenticated",
            history_load_failed: "historyLoadFailed",
          };
          setError(t(errorKeys[code] ?? "historyLoadFailed"));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadHistory();

    return () => {
      active = false;
    };
  }, [filter, refreshKey, t]);

  function getProductName(productId: string | null) {
    const product = products.find((item) => item.id === productId);
    if (!product) return t("deletedProduct");
    return locale === "ar" ? product.name_ar || product.name_fr : product.name_fr;
  }

  function getMovementLabel(type: StockMovement["movement_type"]) {
    switch (type) {
      case "initial_stock":
        return t("initial");
      case "purchase":
        return t("inbound");
      case "sale":
        return t("outbound");
      case "order_cancelled":
        return t("orderCancelled");
      case "adjustment":
        return t("adjustment");
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#141414]">

      <div className="flex flex-col justify-between gap-4 border-b border-white/10 p-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-orange-500/10 p-3">
            <History className="text-orange-400" size={21} />
          </div>

          <div>
            <h2 className="font-bold text-white">
              {t("history")}
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              {t("recent")}
            </p>
          </div>
        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-lg border border-white/10 bg-[#0b0b0b] px-3 py-2 text-sm text-gray-300 outline-none focus:border-orange-500"
        >
          <option value="all">{t("movementAll")}</option>

          {products.map((product) => (
            <option key={product.id} value={product.id}>
              {locale === "ar" ? product.name_ar || product.name_fr : product.name_fr}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="animate-spin text-orange-500" size={25} />
        </div>
      ) : error ? (
        <div className="p-6 text-sm text-red-400">
          {error}
        </div>
      ) : movements.length === 0 ? (
        <div className="flex flex-col items-center py-12 text-center">
          <History size={30} className="text-gray-600" />

          <p className="mt-3 font-semibold text-white">
            {t("noMovements")}
          </p>

          <p className="mt-1 text-sm text-gray-500">
            {t("movementHint")}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-start">

            <thead className="bg-white/[0.03] text-xs uppercase text-gray-500">
              <tr>
                <th className="px-5 py-4">{t("product")}</th>
                <th className="px-5 py-4">{t("movement")}</th>
                <th className="px-5 py-4">{t("quantity")}</th>
                <th className="px-5 py-4">{t("date")}</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-white/5">
              {movements.map((movement) => {
                const incoming = movement.quantity_change > 0;

                return (
                  <tr key={movement.id} className="hover:bg-white/[0.025]">
                    <td className="px-5 py-4">
                      <p className="text-sm font-medium text-white">
                        {getProductName(movement.product_id)}
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        <span dir="ltr">{movement.product_id?.slice(0, 8) ?? "—"}</span>
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        {incoming ? (
                          <ArrowUpCircle size={18} className="text-green-400" />
                        ) : (
                          <ArrowDownCircle size={18} className="text-red-400" />
                        )}

                        <span className="text-sm text-gray-300">
                          {getMovementLabel(movement.movement_type)}
                        </span>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span className={`text-sm font-bold ${
                        incoming ? "text-green-400" : "text-red-400"
                      }`}>
                        {incoming ? "+" : ""}
                        {movement.quantity_change.toLocaleString(locale)}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-xs text-gray-400">
                      {new Date(movement.created_at).toLocaleString(locale)}
                    </td>
                  </tr>
                );
              })}
            </tbody>

          </table>
        </div>
      )}

    </div>
  );
}