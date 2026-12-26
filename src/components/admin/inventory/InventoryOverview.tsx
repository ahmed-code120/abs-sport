import {
  Package,
  Boxes,
  AlertTriangle,
  XCircle,
} from "lucide-react";

import type {
  InventoryProduct,
} from "@/types/inventory";
import { getLocale, getTranslations } from "next-intl/server";

export default async function InventoryOverview({
  products,
}: {
  products: InventoryProduct[];
}) {
  const t = await getTranslations("admin.inventory");
  const locale = await getLocale();
  const totalProducts = products.length;

  const totalUnits = products.reduce(
    (sum, product) => sum + product.stock,
    0
  );

  const lowStock = products.filter(
    (product) =>
      product.stock > 0 &&
      product.stock <= product.low_stock_threshold
  ).length;

  const outOfStock = products.filter(
    (product) => product.stock === 0
  ).length;

  const stats = [
    {
      title: t("totalProducts"),
      value: totalProducts,
      icon: Package,
      color: "text-blue-400",
      background: "bg-blue-500/10",
    },
    {
      title: t("totalUnits"),
      value: totalUnits,
      icon: Boxes,
      color: "text-orange-400",
      background: "bg-orange-500/10",
    },
    {
      title: t("lowStock"),
      value: lowStock,
      icon: AlertTriangle,
      color: "text-yellow-400",
      background: "bg-yellow-500/10",
    },
    {
      title: t("outOfStock"),
      value: outOfStock,
      icon: XCircle,
      color: "text-red-400",
      background: "bg-red-500/10",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => {
        const Icon = stat.icon;

        return (
          <div
            key={stat.title}
            className="rounded-2xl border border-white/10 bg-[#141414] p-5"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">
                {stat.title}
              </p>

              <div className={`rounded-xl p-3 ${stat.background}`}>
                <Icon size={21} className={stat.color} />
              </div>
            </div>

            <p className="mt-5 text-3xl font-bold text-white">
              {stat.value.toLocaleString(locale)}
            </p>
          </div>
        );
      })}
    </div>
  );
}