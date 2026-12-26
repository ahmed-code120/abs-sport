import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

export const adminDashboardStatisticsSchema = z.object({
  total_orders: z.coerce.number().int().nonnegative(),
  pending_orders: z.coerce.number().int().nonnegative(),
  confirmed_orders: z.coerce.number().int().nonnegative(),
  processing_orders: z.coerce.number().int().nonnegative(),
  shipped_orders: z.coerce.number().int().nonnegative(),
  delivered_orders: z.coerce.number().int().nonnegative(),
  cancelled_orders: z.coerce.number().int().nonnegative(),
  total_revenue: z.coerce.number().finite().nonnegative(),
  pending_revenue: z.coerce.number().finite().nonnegative(),
  average_order_value: z.coerce.number().finite().nonnegative(),
  product_count: z.coerce.number().int().nonnegative(),
  low_stock_products: z.coerce.number().int().nonnegative(),
  stock_units: z.coerce.number().int().nonnegative(),
});

export type AdminDashboardStatistics = z.infer<
  typeof adminDashboardStatisticsSchema
>;

const PAGE_SIZE = 1000;
const MAX_FALLBACK_ROWS = 25_000;

type OrderStatisticsRow = {
  status: string;
  total: number | string;
};

type ProductStatisticsRow = {
  stock: number;
  low_stock_threshold: number;
};

export class AdminDashboardStatisticsError extends Error {
  constructor(readonly code: string) {
    super("Admin dashboard statistics are unavailable.");
    this.name = "AdminDashboardStatisticsError";
  }
}

export function isMissingDashboardStatisticsRpc(code: string | undefined) {
  return code === "PGRST202" || code === "42883";
}

export function aggregateAdminDashboardStatistics(
  orders: readonly OrderStatisticsRow[],
  products: readonly ProductStatisticsRow[],
): AdminDashboardStatistics {
  const counts = {
    pending_orders: 0,
    confirmed_orders: 0,
    processing_orders: 0,
    shipped_orders: 0,
    delivered_orders: 0,
    cancelled_orders: 0,
  };
  let totalRevenue = 0;
  let pendingRevenue = 0;
  let deliveredRevenue = 0;
  let deliveredCount = 0;

  for (const order of orders) {
    const total = Number(order.total);
    if (!Number.isFinite(total) || total < 0) {
      throw new AdminDashboardStatisticsError("invalid_order_total");
    }

    switch (order.status) {
      case "pending":
        counts.pending_orders += 1;
        pendingRevenue += total;
        break;
      case "confirmed":
        counts.confirmed_orders += 1;
        break;
      case "processing":
        counts.processing_orders += 1;
        break;
      case "shipped":
        counts.shipped_orders += 1;
        break;
      case "delivered":
        counts.delivered_orders += 1;
        totalRevenue += total;
        deliveredRevenue += total;
        deliveredCount += 1;
        break;
      case "cancelled":
        counts.cancelled_orders += 1;
        break;
      default:
        throw new AdminDashboardStatisticsError("invalid_order_status");
    }
  }

  const stockUnits = products.reduce((sum, product) => {
    if (
      !Number.isSafeInteger(product.stock) ||
      !Number.isSafeInteger(product.low_stock_threshold) ||
      product.stock < 0 ||
      product.low_stock_threshold < 0
    ) {
      throw new AdminDashboardStatisticsError("invalid_product_stock");
    }
    return sum + product.stock;
  }, 0);

  return adminDashboardStatisticsSchema.parse({
    total_orders: orders.length,
    pending_orders: counts.pending_orders,
    confirmed_orders: counts.confirmed_orders,
    processing_orders: counts.processing_orders,
    shipped_orders: counts.shipped_orders,
    delivered_orders: counts.delivered_orders,
    cancelled_orders: counts.cancelled_orders,
    total_revenue: totalRevenue,
    pending_revenue: pendingRevenue,
    average_order_value:
      deliveredCount === 0 ? 0 : deliveredRevenue / deliveredCount,
    product_count: products.length,
    low_stock_products: products.filter(
      (product) => product.stock <= product.low_stock_threshold,
    ).length,
    stock_units: stockUnits,
  });
}

async function readAllOrderStatistics(supabase: SupabaseClient) {
  const rows: OrderStatisticsRow[] = [];

  for (let offset = 0; offset <= MAX_FALLBACK_ROWS; offset += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("orders")
      .select("status,total")
      .order("id", { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) throw new AdminDashboardStatisticsError(error.code);
    const page = (data ?? []) as OrderStatisticsRow[];
    rows.push(...page);

    if (offset === MAX_FALLBACK_ROWS && page.length > 0) {
      throw new AdminDashboardStatisticsError("fallback_order_limit");
    }
    if (page.length < PAGE_SIZE) return rows;
  }

  throw new AdminDashboardStatisticsError("fallback_order_limit");
}

async function readAllActiveProductStatistics(supabase: SupabaseClient) {
  const rows: ProductStatisticsRow[] = [];

  for (let offset = 0; offset <= MAX_FALLBACK_ROWS; offset += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("products")
      .select("stock,low_stock_threshold")
      .eq("is_active", true)
      .order("id", { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) throw new AdminDashboardStatisticsError(error.code);
    const page = (data ?? []) as ProductStatisticsRow[];
    rows.push(...page);

    if (offset === MAX_FALLBACK_ROWS && page.length > 0) {
      throw new AdminDashboardStatisticsError("fallback_product_limit");
    }
    if (page.length < PAGE_SIZE) return rows;
  }

  throw new AdminDashboardStatisticsError("fallback_product_limit");
}

export async function getAdminDashboardStatistics(
  supabase: SupabaseClient,
): Promise<AdminDashboardStatistics> {
  const { data, error } = await supabase.rpc(
    "get_admin_dashboard_statistics",
  );

  if (!error) {
    const row = Array.isArray(data) ? data[0] : data;
    const parsed = adminDashboardStatisticsSchema.safeParse(row);
    if (!parsed.success) {
      throw new AdminDashboardStatisticsError("invalid_rpc_response");
    }
    return parsed.data;
  }

  if (!isMissingDashboardStatisticsRpc(error.code)) {
    throw new AdminDashboardStatisticsError(error.code);
  }

  console.warn(
    "Dashboard statistics RPC is missing; using paged admin table aggregation.",
  );
  const [orders, products] = await Promise.all([
    readAllOrderStatistics(supabase),
    readAllActiveProductStatistics(supabase),
  ]);
  return aggregateAdminDashboardStatistics(orders, products);
}
