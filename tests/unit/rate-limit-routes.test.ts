import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { consumeRateLimit } = vi.hoisted(() => ({
  consumeRateLimit: vi.fn(),
}));

vi.mock("@/lib/security/rate-limit", () => ({
  consumeRateLimit,
  RateLimitUnavailableError: class RateLimitUnavailableError extends Error {},
}));
vi.mock("@/lib/security/turnstile", () => ({
  TurnstileUnavailableError: class TurnstileUnavailableError extends Error {},
  verifyCheckoutTurnstileToken: vi.fn(),
}));
vi.mock("@/lib/supabase/service", () => ({
  createServiceClient: vi.fn(),
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

import { POST as checkoutPost } from "@/app/api/checkout/route";
import { POST as loginPost } from "@/app/api/admin/login/route";
import { POST as trackingPost } from "@/app/api/track/route";

function request(
  path: string,
  options: { origin?: string; contentType?: string } = {},
) {
  const url = `http://localhost${path}`;
  return new NextRequest(url, {
    method: "POST",
    headers: {
      "Content-Type": options.contentType ?? "application/json",
      Host: new URL(url).host,
      "x-real-ip": "203.0.113.10",
      Origin: options.origin ?? "http://localhost",
    },
    body: "{}",
  });
}

describe("rate-limited route responses", () => {
  beforeEach(() => {
    consumeRateLimit.mockReset();
    consumeRateLimit.mockResolvedValue({
      allowed: false,
      remaining: 0,
      retryAfterSeconds: 23,
    });
  });

  it.each([
    ["checkout", checkoutPost, "/api/checkout"],
    ["tracking", trackingPost, "/api/track"],
    ["admin login", loginPost, "/api/admin/login"],
  ])("returns an HTTP 429 and Retry-After for %s", async (_name, post, path) => {
    const response = await post(request(path));
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("23");
    await expect(response.json()).resolves.toMatchObject({
      error: "rate_limited",
      retryAfterSeconds: 23,
    });
  });

  it("rejects cross-origin and non-JSON admin login attempts", async () => {
    const crossOrigin = await loginPost(
      request("/api/admin/login", { origin: "https://attacker.example" }),
    );
    expect(crossOrigin.status).toBe(403);

    const wrongContentType = await loginPost(
      request("/api/admin/login", { contentType: "text/plain" }),
    );
    expect(wrongContentType.status).toBe(415);
    expect(consumeRateLimit).not.toHaveBeenCalled();
  });
});
