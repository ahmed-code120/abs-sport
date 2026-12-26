import { describe, expect, it } from "vitest";
import { adminDashboardStatisticsSchema } from "../../src/lib/admin-dashboard-statistics";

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
});
