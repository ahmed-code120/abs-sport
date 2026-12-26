"use server";

import { headers } from "next/headers";
import { createServiceClient } from "@/lib/supabase/service";
import { consumeRateLimit, RateLimitUnavailableError } from "@/lib/security/rate-limit";
import {
  TurnstileUnavailableError,
  verifyCheckoutTurnstileToken,
} from "@/lib/security/turnstile";
import { redirect } from "next/navigation";
import { z } from "zod";

const checkoutSchema = z.object({
  customer_name: z.string().trim().min(2).max(120),
  customer_phone: z.string().trim().min(8).max(24),
  customer_city: z.string().trim().min(2).max(100),
  customer_address: z.string().trim().min(5).max(500),
  notes: z.string().max(500).optional(),
  cart: z.string().min(2).max(12000),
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

export async function placeOrder(formData: FormData) {
  const requestHeaders = await headers();
  let rateLimit;
  try {
    rateLimit = await consumeRateLimit(
      { scope: "checkout", limit: 5, windowSeconds: 600 },
      requestHeaders,
    );
  } catch (error) {
    if (!(error instanceof RateLimitUnavailableError)) throw error;
    console.error("Checkout rate limiting is unavailable.");
    redirect("/checkout?error=security_unavailable");
  }
  if (!rateLimit.allowed) redirect("/checkout?error=rate_limited");

  const parsed = checkoutSchema.safeParse({
    customer_name: formData.get("customer_name"),
    customer_phone: formData.get("customer_phone"),
    customer_city: formData.get("customer_city"),
    customer_address: formData.get("customer_address"),
    notes: formData.get("notes") || "",
    cart: formData.get("cart"),
  });
  if (!parsed.success) redirect("/checkout?error=validation");

  let cart: unknown;
  try {
    cart = JSON.parse(parsed.data.cart);
  } catch {
    redirect("/cart?error=cart");
  }

  const items = cartSchema.safeParse(cart);
  if (!items.success) redirect("/cart?error=cart");

  let verified: boolean;
  try {
    verified = await verifyCheckoutTurnstileToken(
      String(formData.get("turnstile_token") ?? ""),
    );
  } catch (error) {
    if (!(error instanceof TurnstileUnavailableError)) throw error;
    console.error("Checkout bot verification is unavailable.");
    redirect("/checkout?error=security_unavailable");
  }
  if (!verified) redirect("/checkout?error=verification");

  const supabase = createServiceClient();
  const { data, error } = await supabase.rpc("create_store_order", {
    p_customer_name: parsed.data.customer_name,
    p_customer_phone: parsed.data.customer_phone,
    p_customer_city: parsed.data.customer_city,
    p_customer_address: parsed.data.customer_address,
    p_notes: parsed.data.notes || null,
    p_items: items.data,
  });

  if (error) {
    console.error("Public order creation failed:", error.code);
    redirect("/checkout?error=order_failed");
  }

  const result = Array.isArray(data) ? data[0] : data;
  if (!result?.order_number) redirect("/checkout?error=order_failed");
  redirect(`/order-success?order=${encodeURIComponent(result.order_number)}`);
}
