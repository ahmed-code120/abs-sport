# ABS SPORT

ABS SPORT is a French- and Arabic-localized commerce application built with the Next.js App Router and Supabase. It combines a public sports storefront with role-restricted administration for catalog, inventory, order, and store operations. Order creation and lifecycle changes are delegated to PostgreSQL routines so pricing, stock, and audit records share database transaction boundaries.

The repository is positioned as an operational commerce system, not a static catalog: privileged operations remain server-side, customer-facing reads are separated from administrative access, and database migrations and automated checks are maintained alongside the application.

## Engineering overview

The storefront supports product discovery, a persistent client-side cart, checkout, and order tracking. The administrative application manages products, categories, stock movements, orders, and store settings. PostgreSQL remains authoritative for prices, inventory availability, order totals, and status transitions; the browser supplies intent and presentation state, not trusted business values.

## System architecture

- **Application:** Next.js 16 App Router with React Server Components for server-rendered routes and Client Components for interactive forms, cart state, dialogs, and tables.
- **Backend:** Next.js route handlers and server actions validate requests and enforce access boundaries. Checkout, tracking, and login protections are implemented in route handlers.
- **Persistence:** Supabase PostgreSQL stores catalog, customer orders, inventory movements, status history, profiles, and store settings. RPCs own transactional operations such as checkout, cancellation, and stock adjustment.
- **Authentication and authorization:** Supabase SSR sessions use request cookies. Admin routes and sensitive actions verify the user and admin profile; PostgreSQL RLS and function grants provide the data boundary.
- **Storage:** Product and category images use Supabase Storage buckets with image restrictions and administrator-only write policies.
- **API boundaries:** Browser clients use only the public Supabase URL and publishable key. Checkout and tracking call restricted RPCs through a `server-only` service client; its credential is never exposed to client bundles.
- **Localization:** `next-intl` supplies French and Arabic messages, persisted locale selection, document `lang`/`dir`, and RTL-aware presentation.

## Core capabilities

- Storefront catalog, product details, cart, delivery summary, and order tracking.
- Required Tunisian governorate selection using stable canonical identifiers with localized French and Arabic labels.
- Admin workflows for product/category management, inventory adjustments and movement history, order status changes, and store settings.
- Database-owned checkout pricing and stock deduction, plus transactional cancellation and stock restoration.
- Distributed rate limiting for checkout, tracking, and admin login; server-side Turnstile verification for checkout.
- Dashboard aggregate statistics with a bounded read-only fallback for deployments where the aggregate RPC is missing.

These are implemented application paths. The current test evidence does not establish that every administrative workflow has been exercised end to end against a deployed staging application.

## Security and data integrity

- Admin authorization is checked in application routes/actions and reinforced by PostgreSQL RLS and restricted RPC grants.
- Checkout validates request shape and governorate IDs on the server. PostgreSQL recalculates prices and totals, locks inventory rows, and records the order and stock movements atomically.
- Rate-limit keys are HMAC-derived; client addresses are accepted only from configured edge headers. Production fails closed when abuse-protection configuration is unavailable.
- Service-role access is server-only. Configure `.env.local` or deployment secrets privately; never use `NEXT_PUBLIC_` for privileged credentials. `.env.example` contains placeholders.
- Baseline security headers are configured. CSP remains Report-Only pending complete preview validation; enforcement is not claimed.

See [Security](./docs/SECURITY.md), [Abuse protection](./docs/ABUSE_PROTECTION.md), and [Database](./docs/DATABASE.md) for implementation boundaries and operational requirements.

## Technology stack

- Next.js `^16.1.4`, React `^19.2.3`, and TypeScript `^5.9.3`
- Tailwind CSS `^4.3.5`
- Supabase SSR `^0.12.7` and Supabase JS `^2.121.0`
- `next-intl` `^4.17.5` and Zod `^4.6.7`
- Vitest `^4.1.12`, Playwright `^1.66.1`, and ESLint `^9.39.5`
- Node.js `^20.19.0`, `^22.12.0`, or `>=24.0.0`

## Quality engineering

Vitest covers checkout calculations, order filters, dashboard statistics, localization catalogs, governorate validation, Supabase configuration, image validation, and security controls. At the current checkpoint, `npm test` passes 41 tests across 10 files. The local Playwright suite passes 7 tests covering storefront responsiveness/locales, mobile navigation, login responsiveness, governorate options, and mocked checkout responses.

The browser checkout tests intercept the API; they do not create a customer order. A separate rollback-clean staging SQL transaction exercised order creation, stock deduction, tracking, cancellation, and one-time stock restoration. That database check is not a substitute for staging browser E2E.

Available quality commands are `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e`, and `npm audit`.

## Engineering decisions

- **Keep transactional invariants in PostgreSQL.** Stock locks, server-side price calculation, order writes, inventory movements, and cancellation restoration must succeed or roll back together.
- **Separate public and privileged clients.** The browser uses a publishable key; sensitive RPCs require a server-only service credential and narrowly scoped database grants.
- **Use canonical values at persistence boundaries.** Governorates are stored as stable IDs; translated labels remain a presentation concern. Existing orders retain nullable legacy values.
- **Treat browser state as untrusted.** Cart product IDs and quantities are revalidated against current database records and inventory.
- **Fail closed in production.** Missing distributed rate-limit, Turnstile, or server configuration must not silently disable the corresponding production control.

## Current project status

This repository is a release candidate, not a production-readiness declaration. The readiness migrations and their follow-up fixes were verified on an owner-confirmed isolated staging project; production migration history has not been reconciled and production has not been changed. Full authenticated-admin, storage, concurrency, accessibility, deployed CSP, Vercel configuration, and live abuse-protection validation remain outstanding. Client-approved legal, delivery, returns, and support information must also be supplied before launch.

No deployment URL or license is asserted in this repository. A license must be selected by the owner before third-party reuse terms are implied.

## Repository structure

```text
messages/                 French and Arabic catalogs
src/app/                  Storefront, admin routes, and API handlers
src/components/           Storefront and admin UI
src/lib/                  Supabase clients, validation, security, and domain helpers
src/types/                Shared application types
supabase/migrations/      Database schema, RPC, policy, and storage migrations
tests/unit/               Domain and security unit tests
tests/e2e/                Local Playwright browser checks
docs/                     Architecture, database, security, deployment, and testing notes
```
<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="assets/ksar-phone-dark.svg">
  <source media="(max-width: 600px)" srcset="assets/ksar-phone-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="assets/ksar-dark.svg">
  <img src="assets/ksar-light.svg" width="100%" alt="Ahmed, spelled by the lit doors of a ksar, the old storehouses of Tataouine">
</picture>

# Orders that add up

I'm Ahmed, a backend-focused full-stack developer and IT student at ISET Tataouine, Tunisia. I build web apps for clients, and I'm open to freelance work.

<a href="mailto:ltaiefa012@gmail.com"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/email-dark.svg"><img src="assets/email-light.svg" height="36" alt="Email me at ltaiefa012@gmail.com"></picture></a>
<a href="https://github.com/ahmed-code120/abs-sport"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/code-dark.svg"><img src="assets/code-light.svg" height="36" alt="ABS SPORT code"></picture></a>

<br>

<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="assets/checkout-phone-dark.svg">
  <source media="(max-width: 600px)" srcset="assets/checkout-phone-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="assets/checkout-dark.svg">
  <img src="assets/checkout-light.svg" width="100%" alt="ABS SPORT checkout: lock, check, order, stock and history. One transaction, saved together or not at all">
</picture>

**ABS SPORT** is an online store in French and Arabic for a sports shop, with checkout, order tracking and an admin area for products, stock and orders. Client work that I built alone.

Checkout runs as one PostgreSQL function. It locks the product rows, checks the stock, works out the total on the server, then saves the order, its items, the stock movements and the status history together. If any step fails, nothing is saved.

**Tools:** Next.js, React, TypeScript, PostgreSQL, Docker, React Native, AI API integration
