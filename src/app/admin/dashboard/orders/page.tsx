import {
  getOrders,
  getOrdersStatistics,
} from "./actions";

import OrdersOverview from "@/components/admin/orders/OrdersOverview";
import OrdersTable from "@/components/admin/orders/OrdersTable";
import type { OrderFilters } from "@/types/orders";
import { orderPageQuerySchema } from "@/lib/order-filters";

export const dynamic = "force-dynamic";

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const rawParams = await searchParams;
  const rawQuery = {
    page: firstParam(rawParams.page) ?? "1",
    q: firstParam(rawParams.q) ?? "",
    status: firstParam(rawParams.status) ?? "all",
    date_from: firstParam(rawParams.date_from),
    date_to: firstParam(rawParams.date_to),
  };
  const parsedQuery = orderPageQuerySchema.safeParse(rawQuery);
  const invalidQuery = !parsedQuery.success;
  const query = parsedQuery.success
    ? parsedQuery.data
    : {
        page: 1,
        q: "",
        status: "all" as const,
        date_from: undefined,
        date_to: undefined,
      };
  const filters: OrderFilters = {
    search: query.q || undefined,
    status: query.status === "all" ? undefined : query.status,
    date_from: query.date_from,
    date_to: query.date_to,
  };

  const [initialOrders, statistics] = await Promise.all([
    getOrders(filters, query.page, 20),
    getOrdersStatistics(),
  ]);
  const page = Math.min(query.page, Math.max(initialOrders.totalPages, 1));
  const ordersResult =
    page === query.page ? initialOrders : await getOrders(filters, page, 20);

  return (
    <div className="mx-auto w-full max-w-[1800px] space-y-8">
      <header>
        <p className="text-xs font-medium text-gray-500">
          ABS SPORT / Gestion
        </p>

        <h1 className="mt-2 text-3xl font-bold tracking-tight text-white">
          Gestion des commandes
        </h1>

        <p className="mt-2 text-sm text-gray-400">
          Gérez les commandes clients, les livraisons et les ventes. Les filtres
          et la pagination s’appliquent à l’ensemble de l’historique.
        </p>
      </header>

      <OrdersOverview statistics={statistics} />

      {invalidQuery && (
        <p
          role="alert"
          className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-300"
        >
          Les filtres reçus sont invalides. Vérifiez la période et réessayez.
        </p>
      )}

      <OrdersTable
        orders={ordersResult.data}
        total={ordersResult.total}
        page={page}
        totalPages={ordersResult.totalPages}
        filters={{
          search: query.q,
          status: query.status,
          date_from: query.date_from ?? "",
          date_to: query.date_to ?? "",
        }}
      />
    </div>
  );
}