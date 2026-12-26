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
import {
  AdminDashboardStatisticsError,
  getAdminDashboardStatistics,
} from "@/lib/admin-dashboard-statistics";
import { getLocale, getTranslations } from "next-intl/server";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const t = await getTranslations("admin.dashboard");
  const orderLabels = await getTranslations("admin.orders");
  const locale = await getLocale();
  const supabase = await createClient();
  const [statisticsResult, recentOrders] = await Promise.all([
    getAdminDashboardStatistics(supabase).catch((error: unknown) => {
      console.error(
        "Dashboard statistics failed:",
        error instanceof AdminDashboardStatisticsError
          ? error.code
          : "unexpected_error",
      );
      throw new Error(t("statisticsLoadFailed"));
    }),
    supabase
      .from("orders")
      .select("id,order_number,customer_name,total,status,created_at")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(6),
  ]);

  if (recentOrders.error) {
    console.error("Recent orders query failed:", recentOrders.error.code);
    throw new Error(t("recentOrdersLoadFailed"));
  }

  const statistics = statisticsResult;
  const orders = recentOrders.data ?? [];
  const currency = (value: number) =>
    `${value.toLocaleString(locale, { minimumFractionDigits: 3, maximumFractionDigits: 3 })} TND`;
  const stats = [
    {
      label: t("products"),
      value: statistics.product_count,
      icon: Package,
      href: "/admin/dashboard/products",
    },
    {
      label: t("ordersTotal"),
      value: statistics.total_orders,
      icon: ShoppingCart,
      href: "/admin/dashboard/orders",
    },
    {
      label: t("ordersPending"),
      value: statistics.pending_orders,
      icon: Clock,
      href: "/admin/dashboard/orders?status=pending",
    },
    {
      label: t("lowStock"),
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
            {t("admin")}
          </p>
          <h1 className="mt-2 text-3xl font-black">{t("overview")}</h1>
          <p className="admin-muted mt-2 text-sm">
            {t("description")}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-3">
          <p className="admin-muted text-xs">{t("storeState")}</p>
          <p className="mt-1 text-sm font-bold text-green-600">
            ● {t("operational")}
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
                {stat.value.toLocaleString(locale === "ar" ? "ar-TN" : "fr-TN")}
              </p>
              <p className="admin-muted mt-2 text-xs">
                {t("viewDetails")} <ArrowUpRight data-directional="true" className="inline" size={13} />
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
              <p className="admin-muted text-sm">{t("revenue")}</p>
              <p className="mt-1 text-2xl font-black">
                {currency(statistics.total_revenue)}
              </p>
            </div>
          </div>
          <p className="admin-muted mt-4 text-xs">
            {t("revenueDescription")}
          </p>
        </div>
        <div className="admin-card p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-orange-500/10 p-3 text-orange-600">
              <Boxes />
            </div>
            <div>
              <p className="admin-muted text-sm">              {t("stockUnits")}</p>
              <p className="mt-1 text-2xl font-black">
                {statistics.stock_units.toLocaleString(locale === "ar" ? "ar-TN" : "fr-TN")}
              </p>
            </div>
          </div>
          <p className="admin-muted mt-4 text-xs">
            {t("stockDescription")}
          </p>
        </div>
      </section>

      <section className="admin-card overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] p-4 sm:p-5">
          <div>
            <h2 className="font-black">{t("recentOrders")}</h2>
            <p className="admin-muted mt-1 text-xs">
              {t("recentCustomers")}
            </p>
          </div>
          <Link
            href="/admin/dashboard/orders"
            className="shrink-0 text-xs font-bold text-orange-600 sm:text-sm"
          >
            {t("viewAll")} <ArrowUpRight data-directional="true" className="inline" size={15} />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-start text-sm">
            <thead className="admin-table-header text-xs uppercase">
              <tr>
                <th className="p-4">{orderLabels("reference")}</th>
                <th className="p-4">{t("customer")}</th>
                <th className="p-4">{orderLabels("total")}</th>
                <th className="p-4">{orderLabels("status")}</th>
                <th className="p-4">{orderLabels("date")}</th>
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
                      <span dir="ltr">{order.order_number}</span>
                    </Link>
                  </td>
                  <td className="p-4">{order.customer_name}</td>
                  <td className="p-4 font-bold">
                    {currency(Number(order.total))}
                  </td>
                  <td className="p-4">
                    <span className="rounded-full bg-orange-500/10 px-3 py-1 text-xs font-bold text-orange-600">
                      {orderLabels(order.status)}
                    </span>
                  </td>
                  <td className="admin-muted p-4 text-xs">
                    {new Date(order.created_at).toLocaleDateString(locale === "ar" ? "ar-TN" : "fr-TN")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!orders.length && (
            <p className="admin-muted p-8 text-center sm:p-10">
              {t("emptyOrders")}
            </p>
          )}
        </div>
      </section>

      <footer className="admin-muted border-t border-[var(--border)] pt-5 text-center text-xs">
        ABS SPORT © {new Date().getFullYear()} — {t("admin")}
      </footer>
    </div>
  );
}
