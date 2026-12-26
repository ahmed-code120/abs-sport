# Security

## Current controls

- Browser/SSR user-scoped clients use the publishable key. A separate `server-only` client uses `SUPABASE_SERVICE_ROLE_KEY` only for checkout/tracking RPC calls after server-side controls; that credential must never enter a client bundle.
- The admin layout and server actions verify the Supabase user and `profiles.role`.
- PostgreSQL RLS is enabled on the inspected application tables. Public read policies expose active products/categories; order/customer records are restricted to admins.
- Checkout and tracking expose limited RPC outputs. Checkout recomputes prices and totals in PostgreSQL.
- Storage buckets are public-read by design; inspected staging configuration restricts uploads to image MIME types and 5 MiB. Admin write policies are present there.
- Supabase public URL/key are validated before client construction; validation errors never include their values.
- Baseline `nosniff`, frame denial, referrer, permissions, and production-only HSTS headers are configured. A candidate `Content-Security-Policy-Report-Only` header is active; a local login-page browser check found no violations, but Supabase, Storage, and Turnstile resources remain unverified in staging.
- Product and category image uploads use server-side size/MIME/signature checks. Managed image replacements/deletions happen after successful row changes and only when no remaining record references the URL.
- `.gitignore` ignores `.env*`, `node_modules`, `.next`, and Vercel/build output. `.env.example` contains placeholders only.

## Findings requiring action

1. **Least privilege:** The staging migration set revokes unnecessary API-role table/function privileges. Read-only effective-privilege checks confirmed the intended staging RPC grants; production grants remain unverified and unchanged.
2. **RPC exposure and abuse prevention:** Source rate-limits checkout, tracking, and admin login through Upstash and verifies checkout with Turnstile. Route handlers return HTTP 429 with `Retry-After`; unit tests cover these responses and simulated concurrent atomic counts. Staging now denies anonymous/authenticated checkout/tracking RPC execution and permits `service_role`; live Redis/Turnstile/edge behavior and production rollout remain unverified.
3. **Authentication setting:** The inspected staging Auth configuration reported leaked-password protection disabled. Confirm and enable the setting for each intended deployment, then validate password/session policy before production.
4. **CSP:** A candidate Report-Only policy is configured. It has only been checked on a local login page; keep it in Report-Only pending preview coverage of Supabase, Storage, Turnstile, and all commerce flows, plus review of nonce/inline exceptions.
5. **Failure-path verification:** Main admin category/order/inventory/settings paths return stable errors and log error codes. Verify representative database failures in staging and inspect browser messages/log redaction.
6. **Repository boundary:** `.env.local`, generated/build/browser artifacts, and local data/export paths are ignored. A local pattern scan of non-ignored files and reachable Git history found no credential candidates. Real environment files were excluded from the scan and are never part of the repository; this heuristic result is not a substitute for provider-side secret scanning.

## Secrets and incident hygiene

- Required public variables are `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `NEXT_PUBLIC_TURNSTILE_SITE_KEY` for production checkout.
- Required server-only variables include `SUPABASE_SERVICE_ROLE_KEY`, `TURNSTILE_SECRET_KEY`, `TURNSTILE_EXPECTED_HOSTNAME`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, and `RATE_LIMIT_HASH_SECRET`.
- Do not put service-role keys, Turnstile secrets, or private credentials in client bundles, `.env.example`, logs, or Git.
- `.env.local` is ignored, but ignored status alone does not establish that a credential was never committed elsewhere. Review history after fixing the repository boundary; rotate any credential found in history.
- `.env.example` contains placeholders only. Ignored local environment files must remain local, and any credential exposed outside its approved secret store should be rotated.

## Security test plan

- Use staging test users for anonymous, regular authenticated, and administrator cases.
- Test direct Supabase REST/RPC calls as well as UI/server actions; UI hiding is not authorization.
- Verify grant revocations and RLS policy OR-composition after migrations.
- Test malformed, oversized, repeated, and rate-limited checkout/tracking requests without logging customer details.
- Test file bytes against declared type, size limits, bucket restrictions, replacement, deletion, and shared references.
