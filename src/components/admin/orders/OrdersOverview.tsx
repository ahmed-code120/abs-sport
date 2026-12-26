import {
  ShoppingCart,
  Clock3,
  CheckCircle2,
  Truck,
  XCircle,
  Banknote,
  TrendingUp,
  PackageCheck,
} from "lucide-react";

import type { OrdersStatistics } from "@/types/orders";
import { getLocale, getTranslations } from "next-intl/server";

export default async function OrdersOverview({
  statistics,
}: {
  statistics: OrdersStatistics;
}) {
  const locale = await getLocale();
  const t = await getTranslations("admin.orders");
  const cards = [
    {
      label: t("totalOrders"),
      value: statistics.total_orders,
      icon: ShoppingCart,
      color: "text-orange-600 dark:text-orange-400",
      bg: "bg-orange-500/10",
    },
    {
      label: t("pending"),
      value: statistics.pending_orders,
      icon: Clock3,
      color: "text-yellow-700 dark:text-yellow-400",
      bg: "bg-yellow-500/10",
    },
    {
      label: t("processing"),
      value: statistics.processing_orders,
      icon: PackageCheck,
      color: "text-blue-700 dark:text-blue-400",
      bg: "bg-blue-500/10",
    },
    {
      label: t("delivered"),
      value: statistics.delivered_orders,
      icon: CheckCircle2,
      color: "text-green-700 dark:text-green-400",
      bg: "bg-green-500/10",
    },
    {
      label: t("shipped"),
      value: statistics.shipped_orders,
      icon: Truck,
      color: "text-purple-700 dark:text-purple-400",
      bg: "bg-purple-500/10",
    },
    {
      label: t("cancelled"),
      value: statistics.cancelled_orders,
      icon: XCircle,
      color: "text-red-700 dark:text-red-400",
      bg: "bg-red-500/10",
    },
  ];

  const currency = (value: number) =>
    `${value.toLocaleString(locale, { minimumFractionDigits: 3, maximumFractionDigits: 3 })} TND`;

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-white">
          {t("statusOverview")}
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          {t("overviewDescription")}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.label}
              className="admin-card flex min-h-32 flex-col justify-between p-4 transition hover:border-orange-500/40 sm:p-5"
            >
              <div className="flex items-center justify-between">
                <p className="admin-secondary-text text-sm">
                  {card.label}
                </p>
                <div className={`shrink-0 rounded-xl p-2.5 ${card.bg}`}>
                  <Icon size={20} className={card.color} />
                </div>
              </div>

              <p className="mt-4 text-3xl font-bold tabular-nums">
                {card.value.toLocaleString(locale)}
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="admin-card p-5 lg:col-span-2">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-green-500/10 p-3">
              <Banknote className="text-green-700 dark:text-green-400" size={23} />
            </div>
            <div>
              <p className="admin-secondary-text text-sm">
                {t("revenue")}
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums">
                {currency(statistics.total_revenue)}
              </p>
            </div>
          </div>
          <p className="admin-muted mt-4 text-xs">
            {t("revenueDescription")}
          </p>
        </div>

        <div className="admin-card p-5">
          <div className="flex items-center gap-3">
            <TrendingUp className="text-orange-600 dark:text-orange-400" size={22} />
            <p className="admin-secondary-text text-sm">
              {t("average")}
            </p>
          </div>
          <p className="mt-5 text-2xl font-bold tabular-nums">
            {currency(statistics.average_order_value)}
          </p>
          <p className="admin-muted mt-2 text-xs">
            {t("averageDescription")}
          </p>
        </div>
      </div>
    </section>
  );
}