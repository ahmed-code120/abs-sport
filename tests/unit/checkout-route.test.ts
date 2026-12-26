import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  consumeRateLimit: vi.fn(),
  verifyCheckoutTurnstileToken: vi.fn(),
  createOrder: vi.fn(),
  createServiceClient: vi.fn(),
  SupabaseServiceConfigurationError: class SupabaseServiceConfigurationError extends Error {},
}));

vi.mock("@/lib/security/rate-limit", () => ({
  consumeRateLimit: mocks.consumeRateLimit,
  RateLimitUnavailableError: class RateLimitUnavailableError extends Error {},
}));

vi.mock("@/lib/security/turnstile", () => ({
  verifyCheckoutTurnstileToken: mocks.verifyCheckoutTurnstileToken,
  TurnstileUnavailableError: class TurnstileUnavailableError extends Error {},
}));

vi.mock("@/lib/supabase/service", () => ({
  createServiceClient: mocks.createServiceClient,
  SupabaseServiceConfigurationError: mocks.SupabaseServiceConfigurationError,
}));

import { POST } from "@/app/api/checkout/route";
import { SupabaseServiceConfigurationError } from "@/lib/supabase/service";

const cart = JSON.stringify([
  {
    product_id: "550e8400-e29b-41d4-a716-446655440000",
    quantity: 1,
  },
]);

function checkoutRequest(fields: Record<string, unknown>) {
  return new NextRequest("http://localhost/api/checkout", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      customer_name: "Test Customer",
      customer_phone: "+21612345678",
      customer_governorate: "tunis",
      customer_address: "10 Test Street, Tunis",
      notes: "",
      cart,
      turnstile_token: "test-token",
      ...fields,
    }),
  });
}

describe("checkout governorate validation and persistence handoff", () => {
  beforeEach(() => {
    mocks.consumeRateLimit.mockReset().mockResolvedValue({
      allowed: true,
      remaining: 4,
      retryAfterSeconds: 0,
    });
    mocks.verifyCheckoutTurnstileToken.mockReset().mockResolvedValue(true);
    mocks.createOrder.mockReset().mockResolvedValue({
      data: [{ order_number: "ABS-TEST-ORDER" }],
      error: null,
    });
    mocks.createServiceClient
      .mockReset()
      .mockReturnValue({ rpc: mocks.createOrder });
  });

  it("rejects a missing or arbitrary governorate before creating an order", async () => {
    for (const fields of [
      { customer_governorate: undefined },
      { customer_governorate: "Tunis" },
      { customer_governorate: "not-a-governorate" },
    ]) {
      const response = await POST(checkoutRequest(fields));
      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toEqual({ error: "validation" });
    }

    expect(mocks.createOrder).not.toHaveBeenCalled();
  });

  it("passes the canonical governorate ID to the order-creation RPC", async () => {
    const response = await POST(
      checkoutRequest({ customer_governorate: "sidi_bouzid" }),
    );

    expect(response.status).toBe(201);
    expect(mocks.createOrder).toHaveBeenCalledWith(
      "create_store_order_with_governorate",
      {
        p_customer_name: "Test Customer",
        p_customer_phone: "+21612345678",
        p_customer_governorate: "sidi_bouzid",
        p_customer_address: "10 Test Street, Tunis",
        p_notes: null,
        p_items: [
          {
            product_id: "550e8400-e29b-41d4-a716-446655440000",
            quantity: 1,
          },
        ],
      },
    );
  });

  it("returns a JSON 503 when server-only Supabase configuration is missing", async () => {
    mocks.createServiceClient.mockImplementation(() => {
      throw new SupabaseServiceConfigurationError();
    });

    const response = await POST(checkoutRequest({}));

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({
      error: "service_unavailable",
    });
    expect(mocks.createOrder).not.toHaveBeenCalled();
  });
});
