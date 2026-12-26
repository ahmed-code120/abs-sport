export function getSupabasePublicConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

  if (!url || !key) {
    throw new Error("Supabase public environment variables are required.");
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    throw new Error("Supabase public environment variables are invalid.");
  }

  if (
    !["http:", "https:"].includes(parsedUrl.protocol) ||
    (process.env.NODE_ENV === "production" &&
      parsedUrl.protocol !== "https:") ||
    !parsedUrl.hostname ||
    parsedUrl.username ||
    parsedUrl.password ||
    parsedUrl.search ||
    parsedUrl.hash
  ) {
    throw new Error("Supabase public environment variables are invalid.");
  }

  return {
    url,
    publishableKey: key,
  };
}
