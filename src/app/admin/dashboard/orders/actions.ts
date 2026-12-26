"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminDashboardStatisticsSchema } from "@/lib/admin-dashboard-statistics";
import {
  orderFiltersSchema,
  orderPaginationSchema,
} from "@/lib/order-filters";

import {
  ORDER_STATUSES,
  type Order,
  type OrderDetails,
  type OrderStatus,
  type OrdersStatistics,
  type OrderFilters,
} from "@/types/orders";

const ORDERS_PATH = "/admin/dashboard/orders";
const ORDER_STATUS_SET = new Set<string>(ORDER_STATUSES);

/* =========================================================
   ADMIN AUTHORIZATION
   ========================================================= */

async function getAdminClient() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/admin/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || profile?.role !== "admin") {
    redirect("/admin/login");
  }

  return {
    supabase,
    user,
  };
}

/* =========================================================
   VALIDATION HELPERS
   ========================================================= */

function isValidStatus(value: string): value is OrderStatus {
  return ORDER_STATUS_SET.has(value);
}

function validateOrderId(orderId: string) {
  if (
    typeof orderId !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      orderId
    )
  ) {
    throw new Error("Identifiant de commande invalide.");
  }
}

function refreshOrders() {
  revalidatePath(ORDERS_PATH);
  revalidatePath("/admin/dashboard");
}

/* =========================================================
   GET ALL ORDERS
   ========================================================= */

export async function getOrders(
  filters: OrderFilters = {},
  page = 1,
  pageSize = 20
): Promise<{
  data: Order[];
  total: number;
  totalPages: number;
}> {
  const { supabase } = await getAdminClient();

  const parsedFilters = orderFiltersSchema.safeParse(filters);
  const parsedPagination = orderPaginationSchema.safeParse({
    page,
    pageSize,
  });
  if (!parsedFilters.success || !parsedPagination.success) {
    throw new Error("Filtres ou pagination invalides.");
  }

  const safePage = parsedPagination.data.page;
  const safePageSize = parsedPagination.data.pageSize;
  const safeFilters = parsedFilters.data;

  const from = (safePage - 1) * safePageSize;
  const to = from + safePageSize - 1;

  let query = supabase
    .from("orders")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(from, to);

  if (safeFilters.status && safeFilters.status !== "all") {
    query = query.eq("status", safeFilters.status);
  }

  if (safeFilters.search) {
    const search = safeFilters.search.replace(/[,%()]/g, "");

    if (search) {
      query = query.or(
        [
          `order_number.ilike.%${search}%`,
          `customer_name.ilike.%${search}%`,
          `phone.ilike.%${search}%`,
        ].join(",")
      );
    }
  }

  if (safeFilters.date_from) {
    query = query.gte(
      "created_at",
      `${safeFilters.date_from}T00:00:00.000Z`
    );
  }

  if (safeFilters.date_to) {
    query = query.lte(
      "created_at",
      `${safeFilters.date_to}T23:59:59.999Z`
    );
  }

  const { data, error, count } = await query;

  if (error) {
    console.error("Orders query failed:", error.code);
    throw new Error("Impossible de charger les commandes.");
  }

  const total = count ?? 0;

  return {
    data: (data ?? []).map((order) => ({
      ...order,
      customer_phone: order.phone,
      customer_city: order.city,
      customer_address: order.address,
    })) as Order[],
    total,
    totalPages: Math.ceil(total / safePageSize),
  };
}

/* =========================================================
   GET SINGLE ORDER WITH ITEMS AND HISTORY
   ========================================================= */

export async function getOrderById(
  orderId: string
): Promise<OrderDetails | null> {
  validateOrderId(orderId);

  const { supabase } = await getAdminClient();

  const { data, error } = await supabase
    .from("orders")
    .select(`
      *,
      order_items (*),
      order_status_history (*)
    `)
    .eq("id", orderId)
    .maybeSingle();

  if (error) {
    console.error("Order details query failed:", error.code);
    throw new Error("Impossible de charger le détail de la commande.");
  }

  if (!data) {
    return null;
  }

  const result = {
    ...data,
    customer_phone: data.phone,
    customer_city: data.city,
    customer_address: data.address,
    items: data.order_items ?? [],
    status_history: data.order_status_history ?? [],
  } as unknown as OrderDetails;

  result.status_history.sort(
    (a, b) =>
      new Date(a.changed_at).getTime() -
      new Date(b.changed_at).getTime()
  );

  return result;
}

/* =========================================================
   GET ORDERS STATISTICS
   ========================================================= */

export async function getOrdersStatistics(): Promise<OrdersStatistics> {
  const { supabase } = await getAdminClient();

  const { data, error } = await supabase.rpc(
    "get_admin_dashboard_statistics",
  );

  if (error) {
    console.error("Order statistics RPC failed:", error.code);
    throw new Error("Impossible de charger les statistiques des commandes.");
  }

  const row = Array.isArray(data) ? data[0] : data;
  const parsed = adminDashboardStatisticsSchema.safeParse(row);
  if (!parsed.success) {
    console.error("Order statistics RPC returned an invalid response.");
    throw new Error("Impossible de charger les statistiques des commandes.");
  }

  return {
    total_orders: parsed.data.total_orders,
    pending_orders: parsed.data.pending_orders,
    confirmed_orders: parsed.data.confirmed_orders,
    processing_orders: parsed.data.processing_orders,
    shipped_orders: parsed.data.shipped_orders,
    delivered_orders: parsed.data.delivered_orders,
    cancelled_orders: parsed.data.cancelled_orders,
    total_revenue: parsed.data.total_revenue,
    pending_revenue: parsed.data.pending_revenue,
    average_order_value: parsed.data.average_order_value,
  };
}

/* =========================================================
   INTERNAL STATUS UPDATE
   ========================================================= */

async function changeOrderStatus(
  orderId: string,
  nextStatus: OrderStatus,
  _userId: string,
  cancellationReason?: string
): Promise<Order> {
  validateOrderId(orderId);
  if (!isValidStatus(nextStatus)) throw new Error("Statut de commande invalide.");
  const { supabase } = await getAdminClient();
  const { data, error } = await supabase.rpc("admin_change_order_status", {
    p_order_id: orderId,
    p_next_status: nextStatus,
    p_reason: cancellationReason ?? null,
  });
  if (error) {
    console.error("Order status update failed:", error.code);
    throw new Error("Impossible de modifier la commande.");
  }
  if (!data) throw new Error("Commande introuvable.");
  refreshOrders();
  revalidatePath("/admin/dashboard/inventory");
  return {
    ...data,
    customer_phone: data.phone,
    customer_city: data.city,
    customer_address: data.address,
  } as unknown as Order;
}

/* =========================================================
   UPDATE ORDER STATUS
   ========================================================= */

export async function updateOrderStatus(
  orderId: string,
  nextStatus: OrderStatus
): Promise<{
  success: true;
  order: Order;
}> {
  const { user } = await getAdminClient();

  const order = await changeOrderStatus(
    orderId,
    nextStatus,
    user.id
  );

  return {
    success: true,
    order,
  };
}

/* =========================================================
   CANCEL ORDER
   ========================================================= */

export async function cancelOrder(
  orderId: string,
  reason: string
): Promise<{
  success: true;
  order: Order;
}> {
  const { user } = await getAdminClient();

  if (typeof reason !== "string") {
    throw new Error("Le motif d’annulation est obligatoire.");
  }

  const order = await changeOrderStatus(
    orderId,
    "cancelled",
    user.id,
    reason
  );

  return {
    success: true,
    order,
  };
}