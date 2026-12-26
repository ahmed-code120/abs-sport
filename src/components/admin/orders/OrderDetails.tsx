import Link from "next/link";
import {
  ArrowLeft,
  MapPin,
  Phone,
  User,
  Package,
  StickyNote,
} from "lucide-react";

import type { OrderDetails as OrderDetailsType } from "@/types/orders";
import { getLocale, getTranslations } from "next-intl/server";
import { getTunisianGovernorateLabel } from "@/lib/tunisian-governorates";

import OrderStatusManager from "./OrderStatusManager";
import OrderStatusHistory from "./OrderStatusHistory";
import OrderInvoice from "./OrderInvoice";

export default async function OrderDetails({
  order,
}: {
  order: OrderDetailsType;
}) {
  const locale = await getLocale();
  const t = await getTranslations("admin.orders");
  const governorateLabel = getTunisianGovernorateLabel(
    order.customer_governorate,
    locale,
  );
  const locality =
    order.customer_governorate && order.customer_city === order.customer_governorate
      ? null
      : order.customer_city;
  const currency = (value: number) =>
    `${Number(value).toLocaleString(locale, { minimumFractionDigits: 3, maximumFractionDigits: 3 })} TND`;

  return (
    <div className="space-y-7">
      <div>
        <Link
          href="/admin/dashboard/orders"
          className="mb-5 inline-flex items-center gap-2 text-sm text-gray-400 transition hover:text-orange-400"
        >
          <ArrowLeft data-directional="true" size={17} />
          {t("back")}
        </Link>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs text-gray-500">
              {t("detail")}
            </p>
            <h1 className="mt-2 text-3xl font-bold text-white">
              {t("order")} n° <span dir="ltr">{order.order_number}</span>
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              {t("createdAt", { date: new Date(order.created_at).toLocaleString(locale) })}
            </p>
          </div>

          <span className="w-fit rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold uppercase text-gray-300">
            {t("cash")}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          {/* CUSTOMER */}
          <section className="rounded-2xl border border-white/10 bg-[#141414] p-5">
            <div className="mb-5 flex items-center gap-3">
              <User className="text-orange-400" size={21} />
              <h2 className="font-bold text-white">
                {t("customerInfo")}
              </h2>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <User size={17} className="mt-1 text-gray-500" />
                <div>
                  <p className="text-xs text-gray-500">{t("fullName")}</p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    {order.customer_name}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone size={17} className="mt-1 text-gray-500" />
                <div>
                  <p className="text-xs text-gray-500">{t("phone")}</p>
                  <p dir="ltr" className="mt-1 text-sm font-semibold text-white">
                    {order.customer_phone}
                  </p>
                </div>
              </div>

              {governorateLabel ? (
                <div className="flex items-start gap-3">
                  <MapPin size={17} className="mt-1 text-gray-500" />
                  <div>
                    <p className="text-xs text-gray-500">{t("governorate")}</p>
                    <p className="mt-1 text-sm text-white">{governorateLabel}</p>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3">
                  <MapPin size={17} className="mt-1 text-gray-500" />
                  <div>
                    <p className="text-xs text-gray-500">{t("city")}</p>
                    <p className="mt-1 text-sm text-white">
                      {order.customer_city}
                    </p>
                  </div>
                </div>
              )}
              {governorateLabel && locality && (
                <div className="flex items-start gap-3">
                  <MapPin size={17} className="mt-1 text-gray-500" />
                  <div>
                    <p className="text-xs text-gray-500">{t("city")}</p>
                    <p className="mt-1 text-sm text-white">{locality}</p>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-3">
                <MapPin size={17} className="mt-1 text-gray-500" />
                <div>
                  <p className="text-xs text-gray-500">{t("address")}</p>
                  <p className="mt-1 text-sm text-white">
                    {order.customer_address}
                  </p>
                </div>
              </div>
            </div>

            {order.notes && (
              <div className="mt-5 rounded-xl bg-white/[0.03] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-gray-400">
                  <StickyNote size={15} />
                  {t("notes")}
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm text-gray-300">
                  {order.notes}
                </p>
              </div>
            )}
          </section>

          {/* ITEMS */}
          <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#141414]">
            <div className="flex items-center gap-3 border-b border-white/10 p-5">
              <Package className="text-orange-400" size={21} />
              <h2 className="font-bold text-white">
                {t("items")}
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[500px] text-start">
                <thead className="bg-white/[0.03] text-xs text-gray-500">
                  <tr>
                    <th className="px-5 py-4">{t("product")}</th>
                    <th className="px-5 py-4">{t("quantity")}</th>
                    <th className="px-5 py-4">{t("unitPrice")}</th>
                    <th className="px-5 py-4 text-end">{t("total")}</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/5">
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-5 py-4 text-sm font-medium text-white">
                        {item.product_name_snapshot}
                      </td>
                      <td className="px-5 py-4 text-sm text-gray-300">
                        {item.quantity}
                      </td>
                      <td className="px-5 py-4 text-sm text-gray-300">
                        {currency(item.unit_price)}
                      </td>
                      <td className="px-5 py-4 text-end text-sm font-semibold text-white">
                        {currency(item.line_total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 border-t border-white/10 p-5">
              <div className="flex justify-between text-sm text-gray-400">
                <span>{t("subtotal")}</span>
                <span>{currency(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm text-gray-400">
                <span>{t("deliveryFee")}</span>
                <span>{currency(order.delivery_fee)}</span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-4 text-base font-bold text-white">
                <span>{t("totalToPay")}</span>
                <span className="text-orange-400">
                  {currency(order.total)}
                </span>
              </div>
            </div>
          </section>

          <OrderStatusHistory history={order.status_history} />
        </div>

        {/* SIDEBAR */}
        <aside className="space-y-5">
          <OrderStatusManager
            orderId={order.id}
            currentStatus={order.status}
          />

          <OrderInvoice order={order} />
        </aside>
      </div>
    </div>
  );
}