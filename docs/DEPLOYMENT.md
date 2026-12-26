# Deployment handoff

## Status

No Vercel deployment or production migration was performed. The linked Supabase project was inspected read-only. Production readiness remains blocked by the open items in `PRODUCTION_READINESS_AUDIT.md`.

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
3. Review and apply the required migrations to staging in order, accounting for the linked project already having migrations 002–004. Migration 005 is required by the current dashboard statistics calls.
4. Confirm the `product-images` and `categories` buckets, MIME allowlists, size limits, and admin-only write policies.
5. Confirm RPC signatures, execution grants, table grants, RLS, and policy combinations.
6. Run staging authorization, concurrent checkout, cancellation, image, and end-to-end tests.
7. Take a verified backup and obtain explicit client approval before production migration.

Migration 005 adds reproducible `categories` bucket creation, least-privilege changes, and the dashboard statistics RPC. It has not been applied or staging-tested. Do not apply a migration from this workspace to production automatically.

## Vercel rollout

1. Import the correct project repository (the current workspace has no nested Git metadata; fix that boundary first).
2. Configure the two public Supabase variables in Preview and Production scopes.
3. Configure HTTPS/custom domain and verify Supabase Auth redirect URLs for Preview/Production.
4. Review production headers/CSP, robots/sitemap, analytics, backup, and abuse protection.
5. Run `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm audit`, and staging E2E checks on the deployment commit.
6. Deploy a Preview, verify checkout/auth/storage with staging credentials, then obtain approval for production.

No successful Vercel deployment is claimed. The checkout action currently returns a user-facing redirect on throttling rather than an HTTP 429 response; verify desired HTTP semantics at the routing layer before claiming standards-compliant 429 behavior.
