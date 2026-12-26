import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

function getSupabaseCspOrigins() {
  const configuredUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  try {
    const url = new URL(configuredUrl ?? "");
    if (url.protocol !== "https:" && process.env.NODE_ENV === "production") {
      return { https: "https://*.supabase.co", wss: "wss://*.supabase.co" };
    }

    return {
      https: url.origin,
      wss: url.origin.replace(/^https:/, "wss:").replace(/^http:/, "ws:"),
    };
  } catch {
    return { https: "https://*.supabase.co", wss: "wss://*.supabase.co" };
  }
}

const nextConfig: NextConfig = {
  reactCompiler: true,
  experimental: {
    serverActions: {
      bodySizeLimit: "6mb",
    },
  },
  async headers() {
    const supabaseCsp = getSupabaseCspOrigins();
    const reportOnlyCsp = [
      "default-src 'self'",
      "base-uri 'self'",
      "object-src 'none'",
      "frame-ancestors 'none'",
      "form-action 'self'",
      `connect-src 'self' ${supabaseCsp.https} ${supabaseCsp.wss} https://challenges.cloudflare.com`,
      `img-src 'self' data: blob: ${supabaseCsp.https}`,
      "font-src 'self' data:",
      "frame-src https://challenges.cloudflare.com",
      "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com",
      "style-src 'self' 'unsafe-inline'",
    ].join("; ");
    const securityHeaders = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Content-Security-Policy-Report-Only", value: reportOnlyCsp },
      {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=()",
      },
    ];

    if (process.env.NODE_ENV === "production") {
      securityHeaders.push({
        key: "Strict-Transport-Security",
        value: "max-age=31536000",
      });
    }

    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default withNextIntl(nextConfig);
