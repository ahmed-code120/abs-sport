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

export default function OrdersOverview({
  statistics,
}: {
  statistics: OrdersStatistics;
}) {
  const cards = [
    {
      label: "Commandes au total",
      value: statistics.total_orders,
      icon: ShoppingCart,
      color: "text-orange-400",
      bg: "bg-orange-500/10",
    },
    {
      label: "En attente",
      value: statistics.pending_orders,
      icon: Clock3,
      color: "text-yellow-400",
      bg: "bg-yellow-500/10",
    },
    {
      label: "En préparation",
      value: statistics.processing_orders,
      icon: PackageCheck,
      color: "text-blue-400",
      bg: "bg-blue-500/10",
    },
    {
      label: "Livrées",
      value: statistics.delivered_orders,
      icon: CheckCircle2,
      color: "text-green-400",
      bg: "bg-green-500/10",
    },
    {
      label: "Expédiées",
      value: statistics.shipped_orders,
      icon: Truck,
      color: "text-purple-400",
      bg: "bg-purple-500/10",
    },
    {
      label: "Annulées",
      value: statistics.cancelled_orders,
      icon: XCircle,
      color: "text-red-400",
      bg: "bg-red-500/10",
    },
  ];

  const currency = (value: number) =>
    `${value.toFixed(3)} TND`;

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-white">
          Vue d’ensemble des commandes
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          Suivez les commandes et les performances de votre boutique.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.label}
              className="rounded-2xl border border-white/10 bg-[#141414] p-5 transition hover:border-orange-500/30"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-400">
                  {card.label}
                </p>
                <div className={`rounded-xl p-2.5 ${card.bg}`}>
                  <Icon size={20} className={card.color} />
                </div>
              </div>

              <p className="mt-5 text-3xl font-bold text-white">
                {card.value.toLocaleString("fr-FR")}
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-[#141414] p-5 lg:col-span-2">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-green-500/10 p-3">
              <Banknote className="text-green-400" size={23} />
            </div>
            <div>
              <p className="text-sm text-gray-400">
                Chiffre d’affaires livré
              </p>
              <p className="mt-1 text-2xl font-bold text-white">
                {currency(statistics.total_revenue)}
              </p>
            </div>
          </div>
          <p className="mt-4 text-xs text-gray-500">
            Chiffre d’affaires des commandes livrées uniquement.
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#141414] p-5">
          <div className="flex items-center gap-3">
            <TrendingUp className="text-orange-400" size={22} />
            <p className="text-sm text-gray-400">
              Valeur moyenne des commandes
            </p>
          </div>
          <p className="mt-5 text-2xl font-bold text-white">
            {currency(statistics.average_order_value)}
          </p>
          <p className="mt-2 text-xs text-gray-500">
            Calculée à partir des commandes livrées.
          </p>
        </div>
      </div>
    </section>
  );
}