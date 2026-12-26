import { createHmac } from "node:crypto";
import { isIP } from "node:net";

const RATE_LIMIT_SCRIPT = [
  "local count = redis.call('INCR', KEYS[1])",
  "if count == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end",
  "return { count, redis.call('PTTL', KEYS[1]) }",
].join("\n");

type RateLimitOptions = {
  scope: "checkout" | "tracking" | "admin-login";
  limit: number;
  windowSeconds: number;
};

type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

type UpstashResponse = {
  result?: unknown;
};

export class RateLimitUnavailableError extends Error {
  constructor() {
    super("Distributed rate limiting is unavailable.");
    this.name = "RateLimitUnavailableError";
  }
}

function getRateLimitConfig() {
  const urlValue = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  const hashSecret = process.env.RATE_LIMIT_HASH_SECRET;

  if (!urlValue || !token || !hashSecret) {
    if (process.env.NODE_ENV !== "production") return null;
    throw new RateLimitUnavailableError();
  }

  let url: URL;
  try {
    url = new URL(urlValue);
  } catch {
    throw new RateLimitUnavailableError();
  }

  if (
    url.protocol !== "https:" ||
    !url.hostname ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    hashSecret.length < 32
  ) {
    throw new RateLimitUnavailableError();
  }

  return { url: url.toString(), token, hashSecret };
}

export function getTrustedClientAddress(requestHeaders: Headers) {
  for (const headerName of ["cf-connecting-ip", "x-real-ip"]) {
    const value = requestHeaders.get(headerName)?.trim();
    if (value && isIP(value)) return value;
  }

  throw new RateLimitUnavailableError();
}

export function createRateLimitKey(
  scope: RateLimitOptions["scope"],
  clientAddress: string,
  hashSecret: string,
) {
  const digest = createHmac("sha256", hashSecret)
    .update(`${scope}:${clientAddress}`)
    .digest("hex");
  return `abs-sport:rate-limit:${scope}:${digest}`;
}

export async function consumeRateLimit(
  options: RateLimitOptions,
  requestHeaders: Headers,
): Promise<RateLimitResult> {
  if (
    !Number.isSafeInteger(options.limit) ||
    options.limit < 1 ||
    !Number.isSafeInteger(options.windowSeconds) ||
    options.windowSeconds < 1 ||
    options.windowSeconds > 86400
  ) {
    throw new RateLimitUnavailableError();
  }

  const config = getRateLimitConfig();
  if (!config) {
    return {
      allowed: true,
      remaining: options.limit,
      retryAfterSeconds: 0,
    };
  }

  const clientAddress = getTrustedClientAddress(requestHeaders);
  const key = createRateLimitKey(
    options.scope,
    clientAddress,
    config.hashSecret,
  );

  let response: Response;
  try {
    response = await fetch(config.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        "EVAL",
        RATE_LIMIT_SCRIPT,
        "1",
        key,
        String(options.windowSeconds * 1000),
      ]),
      cache: "no-store",
    });
  } catch {
    throw new RateLimitUnavailableError();
  }

  if (!response.ok) throw new RateLimitUnavailableError();

  let payload: UpstashResponse;
  try {
    payload = (await response.json()) as UpstashResponse;
  } catch {
    throw new RateLimitUnavailableError();
  }

  if (
    !Array.isArray(payload.result) ||
    payload.result.length !== 2 ||
    !Number.isSafeInteger(Number(payload.result[0])) ||
    !Number.isSafeInteger(Number(payload.result[1]))
  ) {
    throw new RateLimitUnavailableError();
  }

  const count = Number(payload.result[0]);
  const ttlMilliseconds = Math.max(0, Number(payload.result[1]));
  if (count < 1 || Number(payload.result[1]) < 0) {
    throw new RateLimitUnavailableError();
  }

  return {
    allowed: count <= options.limit,
    remaining: Math.max(0, options.limit - count),
    retryAfterSeconds: Math.ceil(ttlMilliseconds / 1000),
  };
}
