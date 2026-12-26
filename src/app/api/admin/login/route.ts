import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { readJsonBody, RequestBodyError } from "@/lib/http/read-json-body";
import {
  consumeRateLimit,
  RateLimitUnavailableError,
} from "@/lib/security/rate-limit";
import { rateLimitedResponse } from "@/lib/security/rate-limit-response";
import { createClient } from "@/lib/supabase/server";

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128),
});

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      const requestHost = request.headers.get("host")?.toLowerCase();
      if (!requestHost || new URL(origin).host.toLowerCase() !== requestHost) {
        return NextResponse.json({ error: "forbidden" }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
  }

  if (
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  ) {
    return NextResponse.json(
      { error: "unsupported_media_type" },
      { status: 415 },
    );
  }

  let rateLimit;
  try {
    rateLimit = await consumeRateLimit(
      { scope: "admin-login", limit: 6, windowSeconds: 900 },
      request.headers,
    );
  } catch (error) {
    if (!(error instanceof RateLimitUnavailableError)) throw error;
    console.error("Admin login rate limiting is unavailable.");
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

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "validation" }, { status: 400 });
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return NextResponse.json({ error: "invalid_credentials" }, { status: 401 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    await supabase.auth.signOut();
    return NextResponse.json({ error: "unauthorized" }, { status: 403 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role !== "admin") {
    await supabase.auth.signOut();
    return NextResponse.json({ error: "unauthorized" }, { status: 403 });
  }

  return NextResponse.json({ ok: true });
}
