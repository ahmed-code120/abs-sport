import { describe, expect, it } from "vitest";
import { calculateCheckoutPreview } from "../../src/lib/checkout-preview";

describe("checkout preview", () => {
  it("charges delivery below the free-delivery threshold", () => {
    expect(calculateCheckoutPreview(24.995, 7, 25)).toEqual({
      subtotal: 24.995,
      delivery: 7,
      total: 31.995,
    });
  });

  it("waives delivery at the threshold and rounds TND to millimes", () => {
    expect(calculateCheckoutPreview(25.0010000001, 7.125, 25)).toEqual({
      subtotal: 25.001,
      delivery: 0,
      total: 25.001,
    });
  });

  it("rejects invalid amounts instead of displaying a success-shaped total", () => {
    expect(() => calculateCheckoutPreview(-1, 7, null)).toThrow(RangeError);
  });
});
