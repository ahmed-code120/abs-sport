"use server";

import { consumeRateLimit, RateLimitUnavailableError } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128),
});

export async function login(formData: FormData) {
  const requestHeaders = await headers();
  let rateLimit;
  try {
    rateLimit = await consumeRateLimit(
      { scope: "admin-login", limit: 6, windowSeconds: 900 },
      requestHeaders,
    );
  } catch (error) {
    if (!(error instanceof RateLimitUnavailableError)) throw error;
    console.error("Admin login rate limiting is unavailable.");
    redirect("/admin/login?error=security_unavailable");
  }
  if (!rateLimit.allowed) redirect("/admin/login?error=rate_limited");

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) redirect("/admin/login?error=missing");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) redirect("/admin/login?error=invalid");

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    await supabase.auth.signOut();
    redirect("/admin/login?error=unauthorized");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role !== "admin") {
    await supabase.auth.signOut();
    redirect("/admin/login?error=unauthorized");
  }

  redirect("/admin/dashboard");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
