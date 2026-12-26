"use server";

import { headers } from "next/headers";
import { consumeRateLimit, RateLimitUnavailableError } from "@/lib/security/rate-limit";
import { createServiceClient } from "@/lib/supabase/service";
import { z } from "zod";

const trackingInputSchema = z.object({
  order: z.string().trim().min(8).max(64),
  phone: z.string().trim().min(8).max(24),
});

export type TrackedOrder = {
  order_number: string;
  status: string;
  total: number;
  created_at: string;
  updated_at: string;
};

export async function trackOrder(
  order: string,
  phone: string,
): Promise<TrackedOrder | null> {
  const parsedInput = trackingInputSchema.safeParse({ order, phone });
  if (!parsedInput.success) return null;

  const requestHeaders = await headers();
  let rateLimit;
  try {
    rateLimit = await consumeRateLimit(
      { scope: "tracking", limit: 10, windowSeconds: 600 },
      requestHeaders,
    );
  } catch (error) {
    if (!(error instanceof RateLimitUnavailableError)) throw error;
    console.error("Order tracking rate limiting is unavailable.");
    throw new Error("Le service de suivi est temporairement indisponible.");
  }
  if (!rateLimit.allowed) {
    throw new Error("Le service de suivi est temporairement indisponible.");
  }

  const supabase = createServiceClient();
  const { data, error } = await supabase.rpc("track_store_order", {
    p_order_number: parsedInput.data.order,
    p_customer_phone: parsedInput.data.phone,
  });

  if (error) {
    console.error("Order tracking failed:", error.code);
    throw new Error("Le service de suivi est temporairement indisponible.");
  }

  const result = Array.isArray(data) ? data[0] ?? null : data;
  return result as TrackedOrder | null;
}
