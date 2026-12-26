"use client";

import { Printer } from "lucide-react";
import type { OrderDetails } from "@/types/orders";

const statusLabels: Record<OrderDetails["status"], string> = {
  pending: "En attente",
  confirmed: "Confirmée",
  processing: "En préparation",
  shipped: "Expédiée",
  delivered: "Livrée",
  cancelled: "Annulée",
};

export default function OrderInvoice({
  order,
}: {
  order: OrderDetails;
}) {
  const currency = (value: number) =>
    `${Number(value).toFixed(3)} TND`;

  return (
    <section className="rounded-2xl border border-white/10 bg-[#141414] p-5">
      <button
        type="button"
        onClick={() => window.print()}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold text-gray-300 transition hover:border-orange-500/50 hover:text-orange-400"
      >
        <Printer size={17} />
        Imprimer la facture
      </button>

      <div className="hidden print:block" id="abs-invoice">
        <div className="p-8 text-black">
          <div className="flex justify-between border-b pb-6">
            <div>
              <h1 className="text-3xl font-black">
                ABS SPORT
              </h1>
              <p className="mt-1 text-sm">
                Boutique d’articles de sport
              </p>
            </div>

            <div className="text-right">
              <h2 className="text-xl font-bold">
                FACTURE
              </h2>
              <p className="mt-2 text-sm">
                #{order.order_number}
              </p>
              <p className="text-sm">
                {new Date(order.created_at).toLocaleDateString("fr-FR")}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 py-8">
            <div>
              <h3 className="mb-3 font-bold">Client</h3>
              <p>{order.customer_name}</p>
              <p>{order.customer_phone}</p>
              <p>{order.customer_city}</p>
              <p>{order.customer_address}</p>
            </div>

            <div>
              <h3 className="mb-3 font-bold">Paiement</h3>
              <p>Paiement à la livraison</p>
              <p className="mt-2">
                Statut : {statusLabels[order.status]}
              </p>
            </div>
          </div>

          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-y bg-gray-100">
                <th className="p-3 text-left">Produit</th>
                <th className="p-3 text-center">Quantité</th>
                <th className="p-3 text-right">Prix unitaire</th>
                <th className="p-3 text-right">Total</th>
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
                  <td className="p-3 text-right">
                    {currency(item.unit_price)}
                  </td>
                  <td className="p-3 text-right">
                    {currency(item.line_total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="ml-auto mt-8 max-w-xs space-y-3">
            <div className="flex justify-between">
              <span>Sous-total</span>
              <span>{currency(order.subtotal)}</span>
            </div>

            <div className="flex justify-between">
              <span>Livraison</span>
              <span>{currency(order.delivery_fee)}</span>
            </div>

            <div className="flex justify-between border-t pt-3 text-lg font-bold">
              <span>Total</span>
              <span>{currency(order.total)}</span>
            </div>
          </div>

          <div className="mt-16 border-t pt-5 text-center text-xs text-gray-500">
            Merci d’avoir choisi ABS SPORT.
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