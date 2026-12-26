# Security

## Current controls

- Browser/SSR user-scoped clients use the publishable key. A separate `server-only` client uses `SUPABASE_SERVICE_ROLE_KEY` only for checkout/tracking RPC calls after server-side controls; that credential must never enter a client bundle.
- The admin layout and server actions verify the Supabase user and `profiles.role`.
- PostgreSQL RLS is enabled on the inspected application tables. Public read policies expose active products/categories; order/customer records are restricted to admins.
- Checkout and tracking expose limited RPC outputs. Checkout recomputes prices and totals in PostgreSQL.
- Storage buckets are public-read by design; inspected bucket configuration restricts uploads to image MIME types and 5 MiB. Admin write policies are present in the linked project.
- Supabase public URL/key are validated before client construction; validation errors never include their values.
- Baseline `nosniff`, frame denial, referrer, permissions, and production-only HSTS headers are configured. CSP still needs preview validation.
- Product and category image uploads use server-side size/MIME/signature checks. Managed image replacements/deletions happen after successful row changes and only when no remaining record references the URL.
- `.gitignore` ignores `.env*`, `node_modules`, `.next`, and Vercel/build output. `.env.example` contains placeholders only.

## Findings requiring action

1. **Least privilege:** The linked database grants `anon` and `authenticated` broad public-table privileges including `TRUNCATE`, `TRIGGER`, `REFERENCES`, and `MAINTAIN`. Migration 005 proposes revoking unnecessary grants and narrowing helper access, but must be reviewed and staged before use.
2. **RPC exposure and abuse prevention:** Source now rate-limits checkout, tracking, and admin login through Upstash and verifies checkout with Turnstile. Migration 005 revokes anonymous/authenticated execution of checkout/tracking RPCs and grants `service_role` only. Until the migration is applied, direct RPC calls may bypass application controls. Configure separate staging/production credentials and test the full control chain in staging; throttled Server Actions currently redirect rather than return HTTP 429.
3. **Authentication setting:** Supabase reports leaked-password protection disabled. Enable this in Supabase Auth settings and validate password/session policy before production.
4. **CSP:** Baseline response headers are configured, but no Content Security Policy is set. Define and preview-test a policy compatible with Next.js, Supabase, and image delivery; retain HSTS only for HTTPS production.
5. **Failure-path verification:** Main admin category/order/inventory/settings paths return stable errors and log error codes. Verify representative database failures in staging and inspect browser messages/log redaction.
6. **Repository boundary:** The workspace lacks a nested `.git`; Git resolves to `C:\Users\ahmed`. Commit/staged-secret state for this project cannot be certified until the correct repository boundary is restored. Do not stage the home directory.

## Secrets and incident hygiene

- Required public variables are `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `NEXT_PUBLIC_TURNSTILE_SITE_KEY` for production checkout.
- Required server-only variables include `SUPABASE_SERVICE_ROLE_KEY`, `TURNSTILE_SECRET_KEY`, `TURNSTILE_EXPECTED_HOSTNAME`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, and `RATE_LIMIT_HASH_SECRET`.
- Do not put service-role keys, Turnstile secrets, or private credentials in client bundles, `.env.example`, logs, or Git.
- `.env.local` is ignored, but ignored status alone does not establish that a credential was never committed elsewhere. Review history after fixing the repository boundary; rotate any credential found in history.
- `.env.local` was not read. A local heuristic scan of source, migrations, docs, and selected public configuration files found no high-confidence credential patterns; this is not a full secret scan and does not cover local environment files or Git history.

## Security test plan

- Use staging test users for anonymous, regular authenticated, and administrator cases.
- Test direct Supabase REST/RPC calls as well as UI/server actions; UI hiding is not authorization.
- Verify grant revocations and RLS policy OR-composition after migrations.
- Test malformed, oversized, repeated, and rate-limited checkout/tracking requests without logging customer details.
- Test file bytes against declared type, size limits, bucket restrictions, replacement, deletion, and shared references.
