import { afterEach, describe, expect, it, vi } from "vitest";
import { getSupabasePublicConfig } from "@/lib/supabase/env";

describe("Supabase public environment configuration", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns a valid public URL and publishable key", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "public-test-key");

    expect(getSupabasePublicConfig()).toEqual({
      url: "https://project.supabase.co",
      publishableKey: "public-test-key",
    });
  });

  it("fails clearly when required values are missing", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");

    expect(() => getSupabasePublicConfig()).toThrow(
      "Supabase public environment variables are required.",
    );
  });

  it("rejects URLs containing credentials or non-HTTP protocols", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://user:pass@project.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "public-test-key");
    expect(() => getSupabasePublicConfig()).toThrow(
      "Supabase public environment variables are invalid.",
    );

    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "javascript:alert(1)");
    expect(() => getSupabasePublicConfig()).toThrow(
      "Supabase public environment variables are invalid.",
    );
  });

  it("requires HTTPS for production Supabase URLs", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://project.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "public-test-key");

    expect(() => getSupabasePublicConfig()).toThrow(
      "Supabase public environment variables are invalid.",
    );
  });
});
