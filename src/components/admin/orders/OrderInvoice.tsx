"use client";

import { Printer } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { OrderDetails } from "@/types/orders";
import { getTunisianGovernorateLabel } from "@/lib/tunisian-governorates";

export default function OrderInvoice({
  order,
}: {
  order: OrderDetails;
}) {
  const locale = useLocale();
  const t = useTranslations("admin.orders");
  const governorateLabel = getTunisianGovernorateLabel(
    order.customer_governorate,
    locale,
  );
  const currency = (value: number) =>
    `${Number(value).toLocaleString(locale, { minimumFractionDigits: 3, maximumFractionDigits: 3 })} TND`;

  return (
    <section className="rounded-2xl border border-white/10 bg-[#141414] p-5">
      <button
        type="button"
        onClick={() => window.print()}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold text-gray-300 transition hover:border-orange-500/50 hover:text-orange-400"
      >
        <Printer size={17} aria-hidden="true" />
        {t("printInvoice")}
      </button>

      <div className="hidden print:block" id="abs-invoice">
        <div className="p-8 text-black">
          <div className="flex justify-between border-b pb-6">
            <div>
              <h1 className="text-3xl font-black">
                ABS SPORT
              </h1>
              <p className="mt-1 text-sm">
                {t("sportsStore")}
              </p>
            </div>

            <div className="text-end">
              <h2 className="text-xl font-bold">
                {t("invoice")}
              </h2>
              <p className="mt-2 text-sm">
                <span dir="ltr">#{order.order_number}</span>
              </p>
              <p className="text-sm">
                {new Date(order.created_at).toLocaleDateString(locale)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 py-8">
            <div>
              <h3 className="mb-3 font-bold">{t("customer")}</h3>
              <p>{order.customer_name}</p>
              <p>{order.customer_phone}</p>
              {governorateLabel && (
                <p>
                  {t("governorate")}: {governorateLabel}
                </p>
              )}
              {(!governorateLabel ||
                order.customer_city !== order.customer_governorate) && (
                <p>
                  {t("city")}: {order.customer_city}
                </p>
              )}
              <p>{order.customer_address}</p>
            </div>

            <div>
              <h3 className="mb-3 font-bold">{t("paymentMethod")}</h3>
              <p>{t("cash")}</p>
              <p className="mt-2">
                {t("status")} : {t(order.status)}
              </p>
            </div>
          </div>

          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-y bg-gray-100">
                <th className="p-3 text-start">{t("product")}</th>
                <th className="p-3 text-center">{t("quantity")}</th>
                <th className="p-3 text-end">{t("unitPrice")}</th>
                <th className="p-3 text-end">{t("total")}</th>
              </tr>
            </thead>

            <tbody>
              {order.items.map((item) => (
                <tr key={item.id} className="border-b">
                  <td className="p-3">
                    {item.product_name_snapshot}
                  </td>
                  <td className="p-3 text-center">
                    {item.quantity}
                  </td>
                  <td className="p-3 text-end">
                    {currency(item.unit_price)}
                  </td>
                  <td className="p-3 text-end">
                    {currency(item.line_total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="ms-auto mt-8 max-w-xs space-y-3">
            <div className="flex justify-between">
              <span>{t("subtotal")}</span>
              <span>{currency(order.subtotal)}</span>
            </div>

            <div className="flex justify-between">
              <span>{t("deliveryFee")}</span>
              <span>{currency(order.delivery_fee)}</span>
            </div>

            <div className="flex justify-between border-t pt-3 text-lg font-bold">
              <span>{t("total")}</span>
              <span>{currency(order.total)}</span>
            </div>
          </div>

          <div className="mt-16 border-t pt-5 text-center text-xs text-gray-500">
            {t("thankYou")}
          </div>
        </div>
      </div>

      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden !important;
          }

          #abs-invoice,
          #abs-invoice * {
            visibility: visible !important;
          }

          #abs-invoice {
            display: block !important;
            position: absolute;
            inset: 0;
            width: 100%;
            background: white;
          }

          @page {
            size: A4;
            margin: 10mm;
          }
        }
      `}</style>
    </section>
  );
}