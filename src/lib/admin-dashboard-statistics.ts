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
