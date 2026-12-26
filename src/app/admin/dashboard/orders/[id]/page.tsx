import { notFound } from "next/navigation";

import { getOrderById } from "../actions";

import OrderDetails from "@/components/admin/orders/OrderDetails";

export const dynamic = "force-dynamic";

export default async function OrderDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const order = await getOrderById(id);

  if (!order) {
    notFound();
  }

  return (
    <div className="mx-auto w-full max-w-[1800px]">
      <OrderDetails order={order} />
    </div>
  );
}