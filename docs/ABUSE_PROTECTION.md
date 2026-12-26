# Abuse protection status

## Implemented in source

- Checkout: 5 requests per client IP per 10 minutes, shared through atomic Upstash Redis increments; Cloudflare Turnstile verification requires the `checkout` action and configured hostname.
- Order tracking: 10 requests per client IP per 10 minutes.
- Admin login: 6 attempts per client IP per 15 minutes.
- Keys are HMAC-derived with `RATE_LIMIT_HASH_SECRET`; raw client IPs are not included in Redis keys.
- Client IPs are accepted only from `cf-connecting-ip` or `x-real-ip`. The hosting edge must overwrite/secure these headers and prevent direct-origin bypass.
- Missing/invalid production configuration and Redis/Turnstile failures fail closed. Local non-production development permits unconfigured controls.
- Checkout and tracking calls use a server-only service client. Staging migration `20261226162143_readiness_hardening` revokes public/authenticated execution and grants the RPCs to `service_role` only; effective grants were verified on staging.

## Required before launch

1. Provision distinct staging and production Turnstile and Upstash credentials and configure the expected hostname.
2. Set `SUPABASE_SERVICE_ROLE_KEY` only as a server-side secret. Never use a `NEXT_PUBLIC_` prefix.
3. Before production, reconcile the older migration history and apply the reviewed migration set through the approved production process; staging RPC restrictions do not alter production.
4. Confirm the trusted IP headers at the deployed edge and that the origin cannot be reached around the edge.
5. Exercise threshold, retry, outage, invalid-token, direct-RPC-denial, and authorized-service-role cases in staging.

## HTTP behavior and verification

- Checkout (`POST /api/checkout`), tracking (`POST /api/track`), and admin login (`POST /api/admin/login`) return HTTP 429 with JSON error code `rate_limited` and `Retry-After`.
- API request bodies are size-limited before JSON parsing; login also rejects a mismatched `Origin`.
- Unit tests cover concurrent callers against simulated atomic Redis counts and verify 429/status/header behavior for all three routes. This is not a real Redis concurrency test.
- Real Upstash distributed concurrency/outage behavior, Turnstile verification through the deployed server, trusted edge IP headers, and customer browser behavior remain staging gates. Configure these controls with separate server-side staging and production credentials; never use public browser keys as substitutes for privileged RPC credentials.
