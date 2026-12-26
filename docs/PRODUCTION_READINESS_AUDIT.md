# ABS SPORT Production Readiness Audit

**Audit date:** 2026-12-26  
**Scope:** Repository source, package manifests, local migrations, and read-only inspection of the linked Supabase project's public schema, grants, policies, Storage buckets, migration history, and Supabase security checks. No database changes were applied.

## Executive summary

ABS SPORT is a working Next.js/Supabase storefront and admin application with server-side checkout and stock/order RPCs. The linked database has the application's core tables and enables RLS. Order pagination, focused unit tests, server-side image signature checks, managed-image cleanup, environment validation, baseline security headers, and database aggregate queries are now implemented in source. The application is **not production ready**: migration 005 is still pending, Arabic localization/RTL and abuse controls remain incomplete, staging workflow tests have not run, and legal/deployment gates require client/account access.

The local workspace has no Git metadata of its own: Git resolves the project directory to `C:\Users\ahmed`, and the project appears as an untracked directory. Consequently, this audit cannot certify what source files are committed or establish a safe project-scoped diff. Do not run broad Git cleanup or stage the home-directory repository as part of this work.

## Existing architecture

- **Application:** Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, and Zod.
- **Data/auth:** Supabase SSR/browser clients use the public project URL and publishable key. Server Components and Server Actions query PostgreSQL through Supabase; the Next.js `proxy` refreshes auth claims.
- **Storefront:** `/`, `/products`, `/products/[id]`, `/cart`, `/checkout`, `/order-success`, and `/track`.
- **Administration:** `/admin/login`; protected `/admin/dashboard` overview, products, categories, orders, inventory, and settings routes.
- **Client state:** A root cart provider stores/restores the cart in browser storage.
- **Database:** `products`, `categories`, `profiles`, `orders`, `order_items`, `stock_movements`, `order_status_history`, and `store_settings`. Product/category records include Arabic and French fields; orders use `phone`, `city`, and `address`.
- **Business operations:** Checkout, order tracking, stock adjustment, status changes, and public settings use PostgreSQL RPCs. Checkout reads server-side prices, locks stock rows, and creates the order, line items, stock movements, and initial status history in one transaction. Cancellation validates a transition, locks the order, restores stock, and writes history/movements atomically.
- **Authentication/authorization:** The admin layout and sensitive server actions verify the user and `profiles.role`. Database RLS policies also restrict customer/order data and administrative operations.
- **Storage:** The linked project has public `product-images` and `categories` buckets, each with a 5 MiB limit and image MIME allowlist. Admin-only write policies were observed.

## Findings

### HIGH — Excess database privileges granted to API roles

- **Evidence:** Live ACL inspection showed `anon` and `authenticated` have broad table privileges across public tables, including `TRUNCATE`, `TRIGGER`, `REFERENCES`, and (on this PostgreSQL version) `MAINTAIN`. RLS is enabled on all eight application tables but is not forced. Policies limit ordinary row reads/writes; RLS does not protect `TRUNCATE`.
- **Files:** `supabase/migrations/202612260001_abs_sport_store.sql`, `supabase/migrations/202612260002_live_schema_alignment.sql`.
- **Impact:** Unnecessary capabilities violate least privilege and make future SQL/API exposure substantially more dangerous. The current Supabase REST interface and RLS policies were not shown to provide an anonymous truncate path; this is an over-grant, not a confirmed exploit.
- **Recommended fix:** Prepare and review a migration that revokes nonessential table privileges, restores only the anonymous `SELECT` needed for active products/categories, preserves authenticated admin CRUD under RLS, and removes anonymous execution of unused legacy helpers. Check grants and policies together after migration.
- **Verification:** Read-only checks of `pg_policies`, `pg_class.relrowsecurity`, and effective table/function privileges. Staging authorization tests still required.

### HIGH — Abuse controls are implemented in source but not rollout-verified

- **Evidence:** Checkout now uses a shared Upstash Redis limiter and server-verified Cloudflare Turnstile; tracking and admin login have distributed IP-based limiters. Limiter keys are HMAC-derived and only trusted edge IP headers are accepted. Production fails closed when credentials or a trusted IP are unavailable. Migration 005 revokes anonymous/authenticated execution of checkout/tracking RPCs and grants `service_role` only. These controls have unit/build coverage but are not configured or exercised against staging. Until migration 005 is applied, the existing database grants may still allow direct RPC calls to bypass the new application checks.
- **Files:** `supabase/migrations/202612260002_live_schema_alignment.sql`, `src/app/checkout/actions.ts`, `src/app/track/actions.ts`.
- **Impact:** Without production Redis/Turnstile configuration and migration 005, protections are incomplete. Server Actions currently redirect on throttling rather than returning HTTP 429.
- **Recommended fix:** Configure separate staging/production Turnstile and Upstash credentials, apply and verify migration 005 on staging, confirm trusted edge IP headers and origin restrictions, and decide whether to move throttling to a route handler that can return 429.
- **Verification:** Unit tests cover limiter hashing, trusted headers, atomic increment/deny behavior, Turnstile action/hostname checks, and fail-closed missing configuration. Staging and edge behavior remain unverified.

### HIGH — Arabic localization and RTL are not implemented

- **Evidence:** `next-intl` is installed but unused. The root document is fixed to French, UI strings are hardcoded in French, and there is no language switcher or locale-driven `dir`. Arabic product fields exist but are not used to render a complete Arabic storefront.
- **Files:** `src/app/layout.tsx`, `src/app/**`, `src/components/**`, `package.json`.
- **Impact:** The advertised Arabic/French locale setting does not produce a bilingual application; Arabic users do not receive RTL layout.
- **Recommended fix:** Configure the existing `next-intl` dependency, centralize complete messages, persist a validated locale preference, respect the database default, set `lang` and `dir`, and test all public flows at RTL and LTR breakpoints.
- **Verification:** Translation coverage checks plus desktop/mobile browser tests for both locales, including forms, errors, dialogs, and navigation.

### HIGH — Critical commerce workflows still need isolated staging coverage

- **Evidence:** Unit tests cover checkout preview math, order-filter parsing, aggregate result validation, and image signatures. Playwright smoke tests/configuration exist, but checkout concurrency, cancellation idempotency, CRUD, authorization, and storage have not been exercised against an isolated database.
- **Files:** `tests/unit/`, `tests/e2e/storefront.spec.ts`, `playwright.config.ts`.
- **Impact:** Financial and inventory regressions still lack deterministic end-to-end coverage.
- **Recommended fix:** Run the configured E2E suite against a staging deployment and add isolated integration coverage for mutation workflows. Never run destructive workflow tests against production.
- **Verification:** Unit tests pass locally; staging tests remain pending.

### HIGH — Customer-facing launch policies and contact details are missing

- **Evidence:** `README.md` calls out privacy, terms, delivery/returns, and support contact as launch requirements. `src/components/store/StoreFooter.tsx` asks customers to contact the team but does not provide contact information or policy links.
- **Impact:** Customers lack required service information; legal copy must reflect the actual business and jurisdiction.
- **Recommended fix:** Obtain client-approved legal/policy text and a real support address/phone, then publish and link the appropriate routes. This report does not invent legal terms.
- **Verification:** Client/legal approval and browser review of public links.

### MEDIUM — Order pagination needs staging verification

- **Evidence:** Order search/status/date filters now run in the database and the admin route uses validated 20-row pages with previous/next navigation.
- **Impact:** A pagination regression could still hide older orders if query boundaries are wrong.
- **Recommended fix:** Verify on staging with more than 100 records and filters spanning page boundaries.
- **Verification:** Unit filter tests pass; the multi-page staging scenario remains pending.

### MEDIUM — Dashboard totals fetch unbounded row sets

- **Evidence:** The application now calls an admin-only aggregate RPC and fetches only six recent orders. Migration `202612260005_readiness_hardening.sql` defines the RPC but has not been applied.
- **Impact:** The dashboard statistics route will fail until the reviewed migration is applied to the target database.
- **Recommended fix:** Apply and validate migration 005 on staging before deploying this application version; compare aggregates to SQL ground truth above the REST row cap.
- **Verification:** Static/build tests pass; RPC behavior and authorization remain unverified in a database.

### MEDIUM — Image upload changes need staging verification

- **Evidence:** Product and category image uploads now pass through server actions that validate content signatures and size. Replaced/deleted managed images are cleaned up only after database changes and after checking remaining references. Migration 005 configures category storage.
- **Impact:** Storage policies, upload limits, image validation, and cleanup have not been exercised against staging; pre-existing/non-managed URLs are intentionally not deleted.
- **Recommended fix:** Apply migration 005 on staging and test valid files, renamed non-images, oversized files, replacement, shared references, and deletion.
- **Verification:** Unit tests cover signature/type/size rejection; Supabase Storage behavior remains unverified.

### MEDIUM — Review remaining server-action error surfaces

- **Evidence:** Category, order, inventory, and settings actions now return stable messages and log error codes rather than database messages. Product actions return controlled validation/status codes.
- **Impact:** Remaining error paths still need inspection under real database failures to ensure no internal details reach clients.
- **Recommended fix:** Force representative failures in staging and verify browser messages/log redaction.
- **Verification:** Static checks pass; failure-path staging tests remain pending.

### MEDIUM — Category storage migration is pending

- **Evidence:** Migration 005 now creates the category bucket and admin-only write policies, but it has not been applied.
- **Impact:** A new/staging environment applying only migrations through 004 cannot upload category images.
- **Recommended fix:** Review and apply migration 005 to staging before testing category-image workflows.
- **Verification:** Inspect the bucket limits, MIME types, and policies after staging migration.

### MEDIUM — Security policy still needs preview verification

- **Evidence:** Supabase public URL/key are validated without logging values; frame, content-type, referrer, permissions, and production-only HSTS headers are configured. A Content Security Policy is not configured.
- **Impact:** CSP defense-in-depth and deployment response-header behavior remain unverified.
- **Recommended fix:** Design and test a restrictive CSP on a preview deployment; verify headers and HTTPS behavior before launch.
- **Verification:** Production build passes; preview response headers have not been inspected.

### MEDIUM — SEO metadata and crawler exclusions are incomplete

- **Evidence:** Only global metadata and a catalog title are set. Product detail routes lack generated product metadata; no `robots.txt`, sitemap, canonical URLs, or structured product data were found. Private admin routes are not explicitly excluded from indexing.
- **Impact:** Search previews are generic and private routes have no explicit crawler policy.
- **Recommended fix:** Add accurate per-route/product metadata, sitemap/robots behavior, canonical URLs, and valid product structured data. Keep admin/customer routes out of the sitemap and mark them no-index.
- **Verification:** Inspect rendered metadata and generated crawler files for representative URLs.

### LOW — Responsive/accessibility coverage is incomplete

- **Evidence:** The category form now uses a native modal dialog with a name, description, Escape handling, and browser-managed focus. Existing mobile checks cover the French storefront at 390px only; there is no RTL, 320px, or full admin-route matrix.
- **Impact:** Keyboard and assistive-technology users may lose context; edge viewport regressions can remain undetected.
- **Recommended fix:** Complete the documented viewport/locale matrix and verify focus return, visible focus states, and screen-reader behavior.
- **Verification:** Automated browser and screen-reader review remain pending.

## Verified controls and limits of this audit

- The linked project responded to read-only schema/security queries. The three alignment migrations are recorded as applied (`live_schema_alignment`, `stock_movement_types`, `product_image_storage`); migration 005 remains unapplied.
- Latest local validation: `npm test` passes 20 tests across six files; `npm run typecheck`, `npm run lint`, `npm run build`, and `npm audit` pass (`0 vulnerabilities`).
- Order pagination, basic security headers, environment validation, image signature checks, safe managed-image cleanup, and stable admin error messages are implemented in source.
- RLS is enabled on all eight inspected public tables. Public row policies expose active products/categories; customer/order tables have admin-only policies in the inspected policy set. This does not replace staging authorization tests.
- `create_store_order` recalculates totals and locks stock; the status RPC locks the order and restores stock only on valid transitions. These behaviors were read from migration/function definitions, not exercised concurrently.
- Supabase reported leaked-password protection disabled. Enable it in the Supabase Auth dashboard before production.
- Checkout/tracking now use a server-only service-role client; the service-role grant migration and server secret must be deployed together. Never expose the key to client code.
- No migration was applied, no deployment was performed, no private customer/order rows were queried, and no secret values were read.
- Exact committed/staged state could not be verified because the workspace has no nested Git repository and Git resolves to the user's home directory.
- Legal policy content, Vercel account settings, production WAF configuration, Turnstile credentials, backup/restore drills, and staging end-to-end behavior require client/account access or approval.

## Current assessment

**NOT READY FOR PRODUCTION.** The current application is functional, but the HIGH findings and unverified external quality gates above must be addressed before launch. Passing static checks alone is insufficient.
