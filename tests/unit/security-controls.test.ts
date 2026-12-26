import { afterEach, describe, expect, it, vi } from "vitest";
import {
  consumeRateLimit,
  createRateLimitKey,
  getTrustedClientAddress,
} from "@/lib/security/rate-limit";
import { verifyCheckoutTurnstileToken } from "@/lib/security/turnstile";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("distributed rate-limit helper", () => {
  it("hashes client addresses and separates endpoint scopes", () => {
    const checkoutKey = createRateLimitKey("checkout", "203.0.113.8", "a".repeat(32));
    const trackingKey = createRateLimitKey("tracking", "203.0.113.8", "a".repeat(32));

    expect(checkoutKey).not.toContain("203.0.113.8");
    expect(checkoutKey).not.toBe(trackingKey);
  });

  it("uses trusted edge IP headers and rejects untrusted forwarded headers", () => {
    expect(
      getTrustedClientAddress(
        new Headers({ "cf-connecting-ip": "203.0.113.8" }),
      ),
    ).toBe("203.0.113.8");
    expect(() =>
      getTrustedClientAddress(new Headers({ "x-forwarded-for": "203.0.113.8" })),
    ).toThrow("Distributed rate limiting is unavailable.");
  });

  it("sends atomic Redis increments and denies requests over the limit", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://example.upstash.io");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-token");
    vi.stubEnv("RATE_LIMIT_HASH_SECRET", "a".repeat(32));

    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(JSON.stringify({ result: [3, 30000] }), { status: 200 }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const result = await consumeRateLimit(
      { scope: "tracking", limit: 2, windowSeconds: 60 },
      new Headers({ "x-real-ip": "203.0.113.8" }),
    );

    expect(result).toEqual({
      allowed: false,
      remaining: 0,
      retryAfterSeconds: 30,
    });
    expect(fetchMock).toHaveBeenCalledOnce();
    const requestBody = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
    expect(requestBody[0]).toBe("EVAL");
    expect(requestBody[3]).not.toContain("203.0.113.8");
  });
});

describe("Turnstile verification", () => {
  it("accepts only successful checkout tokens for the configured hostname", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "server-only-test-secret");
    vi.stubEnv("TURNSTILE_EXPECTED_HOSTNAME", "store.example.test");
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          action: "checkout",
          hostname: "store.example.test",
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(verifyCheckoutTurnstileToken("test-token")).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(String(fetchMock.mock.calls[0][1]?.body)).toContain(
      "server-only-test-secret",
    );
  });

  it("rejects unsuccessful or mismatched Turnstile responses", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "server-only-test-secret");
    vi.stubEnv("TURNSTILE_EXPECTED_HOSTNAME", "store.example.test");
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockResolvedValue(
        new Response(
          JSON.stringify({
            success: true,
            action: "checkout",
            hostname: "other.example.test",
          }),
          { status: 200 },
        ),
      ),
    );

    await expect(verifyCheckoutTurnstileToken("test-token")).resolves.toBe(false);
  });

  it("fails closed in production when Turnstile is not configured", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    vi.stubEnv("TURNSTILE_EXPECTED_HOSTNAME", "");

    await expect(verifyCheckoutTurnstileToken("token")).rejects.toThrow(
      "Bot verification is unavailable.",
    );
  });
});
