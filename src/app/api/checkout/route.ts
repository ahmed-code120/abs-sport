import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { readJsonBody, RequestBodyError } from "@/lib/http/read-json-body";
import {
  consumeRateLimit,
  RateLimitUnavailableError,
} from "@/lib/security/rate-limit";
import { rateLimitedResponse } from "@/lib/security/rate-limit-response";
import {
  TurnstileUnavailableError,
  verifyCheckoutTurnstileToken,
} from "@/lib/security/turnstile";
import {
  createServiceClient,
  SupabaseServiceConfigurationError,
} from "@/lib/supabase/service";
import { isTunisianGovernorateId } from "@/lib/tunisian-governorates";

const checkoutSchema = z.object({
  customer_name: z.string().trim().min(2).max(120),
  customer_phone: z.string().trim().min(8).max(24),
  customer_governorate: z.string().refine(isTunisianGovernorateId),
  customer_address: z.string().trim().min(5).max(500),
  notes: z.string().max(500).optional(),
  cart: z.string().min(2).max(12000),
  turnstile_token: z.string().max(2048),
});

const cartSchema = z
  .array(
    z.object({
      product_id: z.string().regex(/^[0-9a-f-]{36}$/i),
      quantity: z.number().int().min(1).max(100),
    }),
  )
  .min(1)
  .max(40);

function errorResponse(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

export async function POST(request: NextRequest) {
  let rateLimit;
  try {
    rateLimit = await consumeRateLimit(
      { scope: "checkout", limit: 5, windowSeconds: 600 },
      request.headers,
    );
  } catch (error) {
    if (!(error instanceof RateLimitUnavailableError)) throw error;
    console.error("Checkout rate limiting is unavailable.");
    return errorResponse("security_unavailable", 503);
  }
  if (!rateLimit.allowed) return rateLimitedResponse(rateLimit.retryAfterSeconds);

  let body: unknown;
  try {
    body = await readJsonBody(request, 16_384);
  } catch (error) {
    if (!(error instanceof RequestBodyError)) throw error;
    return errorResponse(error.code, error.code === "too_large" ? 413 : 400);
  }

  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) return errorResponse("validation", 400);

  let cart: unknown;
  try {
    cart = JSON.parse(parsed.data.cart);
  } catch {
    return errorResponse("invalid_cart", 400);
  }
  const items = cartSchema.safeParse(cart);
  if (!items.success) return errorResponse("invalid_cart", 400);

  let verified: boolean;
  try {
    verified = await verifyCheckoutTurnstileToken(parsed.data.turnstile_token);
  } catch (error) {
    if (!(error instanceof TurnstileUnavailableError)) throw error;
    console.error("Checkout bot verification is unavailable.");
    return errorResponse("security_unavailable", 503);
  }
  if (!verified) return errorResponse("verification", 403);

  let supabase;
  try {
    supabase = createServiceClient();
  } catch (error) {
    if (!(error instanceof SupabaseServiceConfigurationError)) throw error;
    console.error("Checkout Supabase service client is not configured.");
    return errorResponse("service_unavailable", 503);
  }

  const { data, error } = await supabase.rpc(
    "create_store_order_with_governorate",
    {
    p_customer_name: parsed.data.customer_name,
    p_customer_phone: parsed.data.customer_phone,
    p_customer_governorate: parsed.data.customer_governorate,
    p_customer_address: parsed.data.customer_address,
    p_notes: parsed.data.notes || null,
    p_items: items.data,
    },
  );

  if (error) {
    console.error("Public order creation failed:", error.code);
    return errorResponse("order_failed", 422);
  }

  const result = Array.isArray(data) ? data[0] : data;
  if (!result?.order_number) return errorResponse("order_failed", 502);
  return NextResponse.json(
    { redirectUrl: `/order-success?order=${encodeURIComponent(result.order_number)}` },
    { status: 201 },
  );
}
