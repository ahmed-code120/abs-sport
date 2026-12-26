import { describe, expect, it } from "vitest";
import {
  adminDashboardStatisticsSchema,
  aggregateAdminDashboardStatistics,
  isMissingDashboardStatisticsRpc,
} from "../../src/lib/admin-dashboard-statistics";

describe("admin dashboard statistics response", () => {
  it("accepts PostgreSQL aggregate values serialized as strings", () => {
    const result = adminDashboardStatisticsSchema.safeParse({
      total_orders: "12",
      pending_orders: "2",
      confirmed_orders: "1",
      processing_orders: "2",
      shipped_orders: "1",
      delivered_orders: "5",
      cancelled_orders: "1",
      total_revenue: "123.456",
      pending_revenue: "50.000",
      average_order_value: "24.6912",
      product_count: "8",
      low_stock_products: "2",
      stock_units: "42",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.total_revenue).toBe(123.456);
      expect(result.data.product_count).toBe(8);
    }
  });

  it("rejects incomplete or negative aggregates", () => {
    expect(
      adminDashboardStatisticsSchema.safeParse({
        total_orders: -1,
      }).success,
    ).toBe(false);
  });

  it("aggregates order and inventory rows for installations missing the RPC", () => {
    const result = aggregateAdminDashboardStatistics(
      [
        { status: "pending", total: "25.5" },
        { status: "delivered", total: 40 },
        { status: "delivered", total: 60 },
        { status: "cancelled", total: 10 },
      ],
      [
        { stock: 3, low_stock_threshold: 3 },
        { stock: 12, low_stock_threshold: 2 },
      ],
    );

    expect(result).toMatchObject({
      total_orders: 4,
      pending_orders: 1,
      delivered_orders: 2,
      cancelled_orders: 1,
      total_revenue: 100,
      pending_revenue: 25.5,
      average_order_value: 50,
      product_count: 2,
      low_stock_products: 1,
      stock_units: 15,
    });
  });

  it("uses the fallback only for missing-function errors", () => {
    expect(isMissingDashboardStatisticsRpc("PGRST202")).toBe(true);
    expect(isMissingDashboardStatisticsRpc("42883")).toBe(true);
    expect(isMissingDashboardStatisticsRpc("42501")).toBe(false);
    expect(isMissingDashboardStatisticsRpc(undefined)).toBe(false);
  });
});
