# Migration 005 review

**Review date:** 2026-12-26  
**File:** `supabase/migrations/202612260005_readiness_hardening.sql`  
**Execution status:** Not applied. No staging environment was available or verified.

## Environment and safety decision

The Supabase account exposed one active project, reference `jikllrutktnxqvwbiljq`, and no development branches. Its name does not establish that it is staging, so it is treated as production/unknown and was inspected read-only. The remote migration list contains the alignment, stock-movement, and product-image migrations; migration 005 is not recorded. No DDL or data writes were executed.

There is no Supabase CLI or `psql` executable available. Docker is installed, but the Docker daemon is not running, so a local Supabase stack could not be started. The project owner must provide or authorize a separately identified staging project before migration execution.

## Objects and behavior reviewed

1. **API-role privileges**
   - Revokes unnecessary anonymous table access from profiles/orders/order items/stock movements/order history/settings.
   - Leaves anonymous `SELECT` on products/categories for storefront RLS policies.
   - Removes `TRUNCATE`, `REFERENCES`, `TRIGGER`, and `MAINTAIN` from `anon` and `authenticated`; RLS does not restrict `TRUNCATE`.
2. **Legacy stock helper**
   - Detects `adjust_product_stock(uuid, integer)` with `to_regprocedure` before changing its grants, so the migration also works when that legacy overload is absent.
   - If present, only `authenticated` can execute it; the function itself checks admin status.
3. **Admin predicate**
   - Defines `public.is_admin()` with the same observed behavior as the live function: stable, `SECURITY DEFINER`, empty `search_path`, and a boolean result based on the authenticated profile role.
   - Revokes execution from `PUBLIC` and `anon`, then grants it to `authenticated`. Existing admin RLS policies call this function; the authenticated grant is required.
4. **Dashboard aggregate**
   - Creates/replaces `get_admin_dashboard_statistics()` as `STABLE SECURITY INVOKER` with an empty `search_path` and fully qualified table/function names.
   - Grants execution only to `authenticated`; it returns no row unless `is_admin()` is true.
   - Returns counts and sums only, not customer/order detail. Active product count, low-stock count, and stock units are scoped to active products; revenue uses delivered orders.
5. **Checkout and order tracking RPCs**
   - Revokes execution from `PUBLIC`, `anon`, and `authenticated` for the reviewed `create_store_order(text, text, text, text, text, jsonb)` and `track_store_order(text, text)` signatures.
   - Grants execution only to `service_role`. The matching app calls run in server actions after rate limiting and, for checkout, Turnstile verification; the service-role key is guarded by the `server-only` package boundary.
   - This is a material rollout dependency: the migration must be applied before deploying the matching application code. Until then, the currently deployed database grants may still permit direct public RPC calls.
6. **Category Storage**
   - Upserts the public `categories` bucket with a 5 MiB limit and JPEG/PNG/WEBP allowlist.
   - Recreates public-read and authenticated-admin write/update/delete policies for that bucket.

## Schema compatibility

Read-only catalog queries confirmed the required live columns exist: product `is_active`, `stock`, `low_stock_threshold`; category `is_active`; order `status` and `total`; profile `id` and `role`. The expected legacy stock overload and `is_admin()` exist in the linked database. The live policy inspection confirmed authenticated admin policies use `is_admin()` and public product/category reads use active-row predicates.

Migration 005 creates no tables or indexes and does not update customer, order, product, or inventory rows. The category bucket upsert may update bucket configuration; grant and policy changes can affect access immediately.

## Idempotency, reversibility, and risks

- Repeated grant revocations are safe; the optional legacy overload is guarded; functions use `CREATE OR REPLACE`; policies use `DROP POLICY IF EXISTS` before creation; the bucket uses `ON CONFLICT`.
- The migration is incremental for the observed schema but depends on existing application tables and Supabase `storage`/`auth` schemas.
- Checkout/tracking authorization depends on the application deployment having `SUPABASE_SERVICE_ROLE_KEY` configured as a server-only secret. Never expose it with a `NEXT_PUBLIC_` prefix.
- It is **not automatically reversible**: original grants and policy definitions may differ across installations. Capture the full grants/policies/function definitions and a verified backup before applying. Roll back with a reviewed environment-specific script or restore the pre-migration backup; do not guess prior grants.
- No local SQL parser, PostgreSQL server, or staging database was available, so syntax, repeat-application, authorization, aggregate correctness, and rollback remain unverified in an isolated database.

## Required staging execution

1. Obtain a dedicated staging Supabase project and record its project reference separately from production.
2. Confirm its migration history and compare required tables, columns, constraints, functions, grants, RLS policies, and Storage buckets.
3. Take a staging backup/snapshot and export grants/policies/function definitions.
4. Apply migrations 001–005 only where their prerequisites/history require them; do not replay already-applied migrations blindly.
5. Verify the aggregate RPC as admin, authenticated non-admin, and anonymous; verify counts against direct SQL fixtures.
6. Verify anonymous active catalog reads still work, anonymous/authenticated execution of checkout/tracking RPCs is denied, and `service_role` can call the exact expected signatures.
7. Verify anonymous helper/table access is denied; test admin CRUD, category image writes/deletes, and product/order dashboard queries.
8. Test checkout rate limiting/Turnstile and tracking rate limiting through the server actions with staging-only credentials.
9. Re-run migration 005 to confirm repeatability on staging.
10. Record the resulting migration ID and review any Supabase advisor findings.

## Production execution guide

Production execution requires a fresh verified backup, a reviewed staging result, owner approval, configured server-only service-role/Turnstile/Upstash secrets, and a maintenance/deployment window. Apply the exact reviewed SQL through the approved Supabase migration workflow, verify the migration record and grants/policies/RPC/bucket configuration, then deploy the matching application version. If verification fails, stop rollout and use the reviewed rollback/restore plan. This document does not authorize or perform production execution.
