import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { readJsonBody, RequestBodyError } from "@/lib/http/read-json-body";
import {
  consumeRateLimit,
  RateLimitUnavailableError,
} from "@/lib/security/rate-limit";
import { rateLimitedResponse } from "@/lib/security/rate-limit-response";
import {
  createServiceClient,
  SupabaseServiceConfigurationError,
} from "@/lib/supabase/service";

const trackingInputSchema = z.object({
  order: z.string().trim().min(8).max(64),
  phone: z.string().trim().min(8).max(24),
});

export async function POST(request: NextRequest) {
  let rateLimit;
  try {
    rateLimit = await consumeRateLimit(
      { scope: "tracking", limit: 10, windowSeconds: 600 },
      request.headers,
    );
  } catch (error) {
    if (!(error instanceof RateLimitUnavailableError)) throw error;
    console.error("Order tracking rate limiting is unavailable.");
    return NextResponse.json(
      { error: "security_unavailable" },
      { status: 503 },
    );
  }
  if (!rateLimit.allowed) return rateLimitedResponse(rateLimit.retryAfterSeconds);

  let body: unknown;
  try {
    body = await readJsonBody(request, 2048);
  } catch (error) {
    if (!(error instanceof RequestBodyError)) throw error;
    return NextResponse.json(
      { error: error.code },
      { status: error.code === "too_large" ? 413 : 400 },
    );
  }

  const parsedInput = trackingInputSchema.safeParse(body);
  if (!parsedInput.success) {
    return NextResponse.json({ error: "validation" }, { status: 400 });
  }

  let supabase;
  try {
    supabase = createServiceClient();
  } catch (error) {
    if (!(error instanceof SupabaseServiceConfigurationError)) throw error;
    console.error("Order tracking Supabase service client is not configured.");
    return NextResponse.json(
      { error: "service_unavailable" },
      { status: 503 },
    );
  }

  const { data, error } = await supabase.rpc("track_store_order", {
    p_order_number: parsedInput.data.order,
    p_customer_phone: parsedInput.data.phone,
  });
  if (error) {
    console.error("Order tracking failed:", error.code);
    return NextResponse.json({ error: "tracking_unavailable" }, { status: 503 });
  }

  const result = Array.isArray(data) ? (data[0] ?? null) : data;
  return NextResponse.json({ order: result });
}
