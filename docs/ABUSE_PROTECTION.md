# Abuse protection status

## Implemented in source

- Checkout: 5 requests per client IP per 10 minutes, shared through atomic Upstash Redis increments; Cloudflare Turnstile verification requires the `checkout` action and configured hostname.
- Order tracking: 10 requests per client IP per 10 minutes.
- Admin login: 6 attempts per client IP per 15 minutes.
- Keys are HMAC-derived with `RATE_LIMIT_HASH_SECRET`; raw client IPs are not included in Redis keys.
- Client IPs are accepted only from `cf-connecting-ip` or `x-real-ip`. The hosting edge must overwrite/secure these headers and prevent direct-origin bypass.
- Missing/invalid production configuration and Redis/Turnstile failures fail closed. Local non-production development permits unconfigured controls.
- Checkout and tracking calls use a server-only service client. Migration 005 revokes public/authenticated execution and grants the two RPCs to `service_role` only.

## Required before launch

1. Provision distinct staging and production Turnstile and Upstash credentials and configure the expected hostname.
2. Set `SUPABASE_SERVICE_ROLE_KEY` only as a server-side secret. Never use a `NEXT_PUBLIC_` prefix.
3. Apply and validate migration 005 in staging before deploying these server actions; without it, direct database RPC callers may bypass application controls.
4. Confirm the trusted IP headers at the deployed edge and that the origin cannot be reached around the edge.
5. Exercise threshold, retry, outage, invalid-token, direct-RPC-denial, and authorized-service-role cases in staging.

## Known limitation

Throttled Server Actions currently return a localized redirect or generic tracking error rather than an HTTP 429 with a `Retry-After` header. If the client/API contract requires HTTP 429 semantics, implement the limit at a route handler or another response layer that can set the status and header. No staging or production rate-limit service has been contacted from this audit.
