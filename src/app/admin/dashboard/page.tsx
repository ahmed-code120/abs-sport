import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Boxes,
  Clock,
  Package,
  ShoppingCart,
  Wallet,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { adminDashboardStatisticsSchema } from "@/lib/admin-dashboard-statistics";

export const dynamic = "force-dynamic";

const statusLabels: Record<string, string> = {
  pending: "En attente",
  confirmed: "Confirmée",
  processing: "En préparation",
  shipped: "Expédiée",
  delivered: "Livrée",
  cancelled: "Annulée",
};

export default async function DashboardPage() {
  const supabase = await createClient();
  const [{ data: statisticsResult, error: statisticsError }, recentOrders] =
    await Promise.all([
      supabase.rpc("get_admin_dashboard_statistics"),
      supabase
        .from("orders")
        .select("id,order_number,customer_name,total,status,created_at")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(6),
  ]);

  if (statisticsError) {
    console.error("Dashboard statistics RPC failed:", statisticsError.code);
    throw new Error("Impossible de charger les statistiques du tableau de bord.");
  }
  if (recentOrders.error) {
    console.error("Recent orders query failed:", recentOrders.error.code);
    throw new Error("Impossible de charger les commandes récentes.");
  }

  const rawStatistics = Array.isArray(statisticsResult)
    ? statisticsResult[0]
    : statisticsResult;
  const parsedStatistics =
    adminDashboardStatisticsSchema.safeParse(rawStatistics);
  if (!parsedStatistics.success) {
    console.error("Dashboard statistics RPC returned an invalid response.");
    throw new Error("Impossible de charger les statistiques du tableau de bord.");
  }

  const statistics = parsedStatistics.data;
  const orders = recentOrders.data ?? [];
  const stats = [
    {
      label: "Produits",
      value: statistics.product_count,
      icon: Package,
      href: "/admin/dashboard/products",
    },
    {
      label: "Commandes au total",
      value: statistics.total_orders,
      icon: ShoppingCart,
      href: "/admin/dashboard/orders",
    },
    {
      label: "Commandes en attente",
      value: statistics.pending_orders,
      icon: Clock,
      href: "/admin/dashboard/orders?status=pending",
    },
    {
      label: "Stocks faibles",
      value: statistics.low_stock_products,
      icon: AlertTriangle,
      href: "/admin/dashboard/inventory",
    },
  ];

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="admin-muted text-xs font-bold uppercase tracking-[.2em]">
            ABS SPORT / Administration
          </p>
          <h1 className="mt-2 text-3xl font-black">Vue d’ensemble</h1>
          <p className="admin-muted mt-2 text-sm">
            Suivez l’activité et les performances de votre boutique.
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-3">
          <p className="admin-muted text-xs">État de la boutique</p>
          <p className="mt-1 text-sm font-bold text-green-600">
            ● Opérationnelle
          </p>
        </div>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.label}
              href={stat.href}
              className="admin-card group p-5 transition hover:-translate-y-1 hover:border-orange-500/50"
            >
              <div className="flex items-center justify-between">
                <span className="admin-muted text-sm">{stat.label}</span>
                <Icon className="text-orange-500" size={21} />
              </div>
              <p className="mt-5 text-3xl font-black tabular-nums">
                {stat.value.toLocaleString("fr-FR")}
              </p>
              <p className="admin-muted mt-2 text-xs">
                Voir les détails <ArrowUpRight className="inline" size={13} />
              </p>
            </Link>
          );
        })}
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="admin-card p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-green-500/10 p-3 text-green-600">
              <Wallet />
            </div>
            <div>
              <p className="admin-muted text-sm">Chiffre d’affaires livré</p>
              <p className="mt-1 text-2xl font-black">
                {statistics.total_revenue.toFixed(3)} TND
              </p>
            </div>
          </div>
          <p className="admin-muted mt-4 text-xs">
            Calculé uniquement à partir des commandes livrées.
          </p>
        </div>
        <div className="admin-card p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-orange-500/10 p-3 text-orange-600">
              <Boxes />
            </div>
            <div>
              <p className="admin-muted text-sm">Unités en stock</p>
              <p className="mt-1 text-2xl font-black">
                {statistics.stock_units.toLocaleString("fr-FR")}
              </p>
            </div>
          </div>
          <p className="admin-muted mt-4 text-xs">
            Quantité totale enregistrée pour les produits actifs.
          </p>
        </div>
      </section>

      <section className="admin-card overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] p-4 sm:p-5">
          <div>
            <h2 className="font-black">Commandes récentes</h2>
            <p className="admin-muted mt-1 text-xs">
              Dernières commandes clients
            </p>
          </div>
          <Link
            href="/admin/dashboard/orders"
            className="shrink-0 text-xs font-bold text-orange-600 sm:text-sm"
          >
            Tout voir <ArrowUpRight className="inline" size={15} />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead className="admin-table-header text-xs uppercase">
              <tr>
                <th className="p-4">Référence</th>
                <th className="p-4">Client</th>
                <th className="p-4">Total</th>
                <th className="p-4">Statut</th>
                <th className="p-4">Date</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr
                  key={order.id}
                  className="admin-table-row border-t border-[var(--border)]"
                >
                  <td className="p-4">
                    <Link
                      href={`/admin/dashboard/orders/${order.id}`}
                      className="font-bold text-orange-600"
                    >
                      {order.order_number}
                    </Link>
                  </td>
                  <td className="p-4">{order.customer_name}</td>
                  <td className="p-4 font-bold">
                    {Number(order.total).toFixed(3)} TND
                  </td>
                  <td className="p-4">
                    <span className="rounded-full bg-orange-500/10 px-3 py-1 text-xs font-bold text-orange-600">
                      {statusLabels[order.status] || order.status}
                    </span>
                  </td>
                  <td className="admin-muted p-4 text-xs">
                    {new Date(order.created_at).toLocaleDateString("fr-FR")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!orders.length && (
            <p className="admin-muted p-8 text-center sm:p-10">
              Aucune commande pour le moment.
            </p>
          )}
        </div>
      </section>

      <footer className="admin-muted border-t border-[var(--border)] pt-5 text-center text-xs">
        ABS SPORT © {new Date().getFullYear()} — Administration
      </footer>
    </div>
  );
}
