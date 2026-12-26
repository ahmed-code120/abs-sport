import "server-only";

import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicConfig } from "./env";

export class SupabaseServiceConfigurationError extends Error {
  constructor() {
    super("Supabase server-side service configuration is required.");
    this.name = "SupabaseServiceConfigurationError";
  }
}

export function createServiceClient() {
  const { url, publishableKey } = getSupabasePublicConfig();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!serviceRoleKey || serviceRoleKey === publishableKey) {
    throw new SupabaseServiceConfigurationError();
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
}
