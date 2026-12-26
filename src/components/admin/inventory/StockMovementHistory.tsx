"use client";

import { useEffect, useState } from "react";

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
          setError(
            err instanceof Error
              ? err.message
              : "Impossible de charger l’historique du stock."
          );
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
  }, [filter, refreshKey]);

  function getProductName(productId: string | null) {
    return (
      products.find((product) => product.id === productId)?.name_fr ??
      "Produit supprimé ou indisponible"
    );
  }

  function getMovementLabel(type: StockMovement["movement_type"]) {
    switch (type) {
      case "initial_stock":
        return "Stock initial";
      case "purchase":
        return "Entrée de stock";
      case "sale":
        return "Sortie de stock";
      case "order_cancelled":
        return "Commande annulée";
      case "adjustment":
        return "Ajustement du stock";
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
              Historique du stock
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              Derniers mouvements de stock
            </p>
          </div>
        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-lg border border-white/10 bg-[#0b0b0b] px-3 py-2 text-sm text-gray-300 outline-none focus:border-orange-500"
        >
          <option value="all">Tous les produits</option>

          {products.map((product) => (
            <option key={product.id} value={product.id}>
              {product.name_fr}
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
            Aucun mouvement de stock
          </p>

          <p className="mt-1 text-sm text-gray-500">
            Les mouvements de stock apparaîtront ici.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left">

            <thead className="bg-white/[0.03] text-xs uppercase text-gray-500">
              <tr>
                <th className="px-5 py-4">Produit</th>
                <th className="px-5 py-4">Mouvement</th>
                <th className="px-5 py-4">Quantité</th>
                <th className="px-5 py-4">Date</th>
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
                        {movement.product_id?.slice(0, 8) ?? "—"}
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
                        {movement.quantity_change}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-xs text-gray-400">
                      {new Date(movement.created_at).toLocaleString("fr-FR")}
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