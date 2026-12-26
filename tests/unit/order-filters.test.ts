import { describe, expect, it } from "vitest";
import {
  orderFiltersSchema,
  orderPageQuerySchema,
  orderPaginationSchema,
} from "../../src/lib/order-filters";

describe("order filter validation", () => {
  it("accepts bounded search, status, and a valid inclusive date range", () => {
    const result = orderPageQuerySchema.safeParse({
      page: "3",
      q: "ABS-123",
      status: "shipped",
      date_from: "2026-01-01",
      date_to: "2026-12-31",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(3);
      expect(result.data.status).toBe("shipped");
    }
  });

  it("rejects impossible dates and reversed ranges", () => {
    expect(
      orderFiltersSchema.safeParse({
        date_from: "2026-02-30",
      }).success,
    ).toBe(false);
    expect(
      orderFiltersSchema.safeParse({
        date_from: "2026-05-01",
        date_to: "2026-04-30",
      }).success,
    ).toBe(false);
  });

  it("rejects unsupported statuses and unbounded pagination", () => {
    expect(
      orderPageQuerySchema.safeParse({ status: "unknown" }).success,
    ).toBe(false);
    expect(
      orderPaginationSchema.safeParse({ page: 1, pageSize: 1000000 }).success,
    ).toBe(false);
  });
});
