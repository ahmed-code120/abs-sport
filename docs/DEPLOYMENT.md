# Deployment handoff

## Status

No Vercel deployment or production migration was performed. The owner-confirmed staging project received migrations `20261226162143`, `20261226162652`, and `20261226162814`, with database-level checkout/stock/governorate/cancellation checks. Production rollout remains blocked by migration-history reconciliation, deployment configuration review, live abuse-control verification, and the staging/browser/accessibility gates described below.

## Environment

Required at build/runtime:

| Variable | Scope | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project API URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public | Supabase publishable/anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Calls the narrowly scoped checkout/tracking RPCs; never expose to the browser |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Public | Checkout Turnstile widget |
| `TURNSTILE_SECRET_KEY` | Server only | Verifies checkout Turnstile tokens |
| `TURNSTILE_EXPECTED_HOSTNAME` | Server only | Expected production/preview hostname for verification |
| `UPSTASH_REDIS_REST_URL` | Server only | Shared distributed rate-limit store |
| `UPSTASH_REDIS_REST_TOKEN` | Server only | Redis REST authentication |
| `RATE_LIMIT_HASH_SECRET` | Server only | HMAC key for pseudonymized client-IP limiter keys (minimum 32 characters) |

`.env.example` contains placeholders; copy it to `.env.local` for local work. Never commit `.env.local`. Production fails closed for missing abuse-protection configuration. Use separate staging and production credentials; obtain values from the account owner rather than inventing them. Do not copy production secrets into local or preview environments.

## Supabase rollout

1. Create/refresh a staging project from a current production backup.
2. Inspect the base tables and existing RLS policies; `202612260001_abs_sport_store.sql` assumes core tables already exist.
3. Staging has the three readiness migrations recorded. Before production, reconcile the older local migrations 001–004 with the target's history without forcing or fabricating migration records; do not use `supabase db push` until that mapping is approved.
4. Confirm the `product-images` and `categories` buckets, MIME allowlists, size limits, and admin-only write policies.
5. Confirm RPC signatures, execution grants, table grants, RLS, and policy combinations.
6. Run staging authorization, concurrent checkout, cancellation, image, and end-to-end tests.
7. Take a verified backup and obtain explicit client approval before production migration.

The staging checks verified dashboard aggregate grants and results, governorate persistence, checkout stock deduction, tracking, one-time cancellation/restoration, invalid governorate rejection, and no retained test fixture. Full browser E2E, image uploads, and distributed rate limiting remain unverified. Do not apply these migrations to production automatically.

## Vercel rollout

1. Import the project-local Git repository at the workspace root.
2. Configure the public Supabase variables in Preview and Production scopes; keep all service-role, Turnstile-secret, and Redis values server-only.
3. Configure HTTPS/custom domain and verify Supabase Auth redirect URLs for Preview/Production.
4. Review production headers/CSP, robots/sitemap, analytics, backup, and abuse protection.
5. Run `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm audit`, and staging E2E checks on the deployment commit.
6. Deploy a Preview, verify checkout/auth/storage with staging credentials, then obtain approval for production.

No successful Vercel deployment is claimed. Checkout, tracking, and login route handlers now return HTTP 429 plus `Retry-After`; production edge-header behavior and Upstash integration still require staging validation.
