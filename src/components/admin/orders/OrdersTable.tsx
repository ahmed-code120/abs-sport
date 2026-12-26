"use client";

import Link from "next/link";
import {
  Search,
  ShoppingCart,
  Eye,
  CalendarDays,
  Filter,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import type { Order, OrderStatus } from "@/types/orders";

const statusStyles: Record<OrderStatus, string> = {
  pending: "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400",
  confirmed: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
  processing: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400",
  shipped: "bg-purple-500/10 text-purple-700 dark:text-purple-400",
  delivered: "bg-green-500/10 text-green-700 dark:text-green-400",
  cancelled: "bg-red-500/10 text-red-700 dark:text-red-400",
};

export default function OrdersTable({
  orders,
  total,
  page,
  totalPages,
  filters,
}: {
  orders: Order[];
  total: number;
  page: number;
  totalPages: number;
  filters: {
    search: string;
    status: OrderStatus | "all";
    date_from: string;
    date_to: string;
  };
}) {
  const locale = useLocale();
  const t = useTranslations("admin.orders");
  const common = useTranslations("common");
  const currency = (value: number) =>
    `${Number(value).toLocaleString(locale, { minimumFractionDigits: 3, maximumFractionDigits: 3 })} TND`;
  const statusLabels: Record<OrderStatus, string> = {
    pending: t("pending"),
    confirmed: t("confirmed"),
    processing: t("processing"),
    shipped: t("shipped"),
    delivered: t("delivered"),
    cancelled: t("cancelled"),
  };
  function pageHref(targetPage: number) {
    const params = new URLSearchParams();
    if (filters.search) params.set("q", filters.search);
    if (filters.status !== "all") params.set("status", filters.status);
    if (filters.date_from) params.set("date_from", filters.date_from);
    if (filters.date_to) params.set("date_to", filters.date_to);
    params.set("page", String(targetPage));
    return `/admin/dashboard/orders?${params.toString()}`;
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold text-white">
            {t("all")}
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            {t("found", { count: total.toLocaleString(locale) })}
          </p>
        </div>

        <span className="rounded-lg bg-white/5 px-3 py-2 text-xs text-gray-400">
          {common("page")} {page.toLocaleString(locale)} {common("of")} {Math.max(totalPages, 1).toLocaleString(locale)}
        </span>
      </div>

      <form
        method="get"
        action="/admin/dashboard/orders"
        className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_190px_180px_180px_auto_auto]"
      >
        <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#141414] px-4 py-3 focus-within:border-orange-500/50">
          <Search size={18} className="text-gray-500" />
          <input
            name="q"
            defaultValue={filters.search}
            placeholder={t("searchPlaceholder")}
            aria-label={t("searchPlaceholder")}
            className="w-full bg-transparent text-sm text-white outline-none placeholder:text-gray-500"
          />
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#141414] px-3">
          <Filter size={16} className="text-gray-500" />
          <select
            name="status"
            defaultValue={filters.status}
            className="w-full bg-transparent py-3 text-sm text-gray-300 outline-none"
          >
            <option value="all">{t("allStatuses")}</option>
            {Object.entries(statusLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#141414] px-3">
          <CalendarDays size={16} className="text-gray-500" />
          <input
            type="date"
            name="date_from"
            aria-label={t("dateFrom")}
            defaultValue={filters.date_from}
            className="w-full bg-transparent py-3 text-sm text-gray-300 outline-none"
          />
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#141414] px-3">
          <CalendarDays size={16} className="text-gray-500" />
          <input
            type="date"
            name="date_to"
            aria-label={t("dateTo")}
            defaultValue={filters.date_to}
            className="w-full bg-transparent py-3 text-sm text-gray-300 outline-none"
          />
        </div>

        <button
          type="submit"
          className="rounded-xl bg-orange-500 px-4 py-3 text-sm font-bold text-white transition hover:bg-orange-600"
        >
          {t("filter")}
        </button>
        <Link
          href="/admin/dashboard/orders"
          className="flex items-center justify-center rounded-xl border border-white/10 px-4 py-3 text-sm text-gray-400 transition hover:bg-white/5 hover:text-white"
        >
          {common("clear")}
        </Link>
      </form>

      {/* TABLE */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#141414]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-start">
            <thead className="bg-white/[0.03] text-xs uppercase tracking-wider text-gray-500">
              <tr>
                <th className="px-5 py-4">{t("order")}</th>
                <th className="px-5 py-4">{t("client")}</th>
                <th className="px-5 py-4">{t("date")}</th>
                <th className="px-5 py-4">{t("payment")}</th>
                <th className="px-5 py-4">{t("total")}</th>
                <th className="px-5 py-4">{t("status")}</th>
                <th className="px-5 py-4 text-end">{t("details")}</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-white/5">
              {orders.map((order) => (
                <tr
                  key={order.id}
                  className="transition hover:bg-white/[0.025]"
                >
                  <td className="px-5 py-4">
                    <p className="text-sm font-bold text-white">
                      <span dir="ltr">#{order.order_number}</span>
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      <span dir="ltr">{order.id.slice(0, 8)}</span>
                    </p>
                  </td>

                  <td className="px-5 py-4">
                    <p className="text-sm font-medium text-white">
                      {order.customer_name}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      {order.customer_phone}
                    </p>
                  </td>

                  <td className="px-5 py-4 text-sm text-gray-400">
                    {new Date(order.created_at).toLocaleDateString(locale)}
                  </td>

                  <td className="px-5 py-4">
                    <span className="rounded-lg bg-white/5 px-2.5 py-1.5 text-xs text-gray-300">
                      {t("cash")}
                    </span>
                  </td>

                  <td className="px-5 py-4 text-sm font-bold text-white">
                    {currency(order.total)}
                  </td>

                  <td className="px-5 py-4">
                    <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyles[order.status]}`}>
                      {statusLabels[order.status]}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex justify-end">
                      <Link
                        href={`/admin/dashboard/orders/${order.id}`}
                        title={t("viewDetails")}
                        className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-gray-300 transition hover:border-orange-500/50 hover:text-orange-400"
                      >
                        <Eye size={15} />
                        {t("view")}
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {orders.length === 0 && (
          <div className="flex flex-col items-center py-16 text-center">
            <ShoppingCart size={34} className="text-gray-600" />
            <h3 className="mt-4 font-semibold text-white">
              {t("empty")}
            </h3>
            <p className="mt-2 text-sm text-gray-500">
              {t("emptyHint")}
            </p>
          </div>
        )}
      </div>

      <nav
        aria-label={t("pagination")}
        className="flex flex-col items-center justify-between gap-3 text-sm sm:flex-row"
      >
        <p className="text-gray-400">
          {total === 0
            ? t("none")
            : t("showing", {
                from: ((page - 1) * 20 + 1).toLocaleString(locale),
                to: Math.min(page * 20, total).toLocaleString(locale),
                total: total.toLocaleString(locale),
              })}
        </p>
        <div className="flex items-center gap-2">
          {page > 1 ? (
            <Link
              href={pageHref(page - 1)}
              className="rounded-lg border border-white/10 px-4 py-2 text-gray-300 hover:bg-white/5"
            >
              {common("previous")}
            </Link>
          ) : (
            <span className="rounded-lg border border-white/5 px-4 py-2 text-gray-600">
              {common("previous")}
            </span>
          )}
          {page < totalPages ? (
            <Link
              href={pageHref(page + 1)}
              className="rounded-lg border border-white/10 px-4 py-2 text-gray-300 hover:bg-white/5"
            >
              {common("next")}
            </Link>
          ) : (
            <span className="rounded-lg border border-white/5 px-4 py-2 text-gray-600">
              {common("next")}
            </span>
          )}
        </div>
      </nav>
    </section>
  );
}