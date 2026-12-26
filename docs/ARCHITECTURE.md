# Architecture

## Runtime

ABS SPORT uses the Next.js 16 App Router with React Server Components by default. Client Components are used for cart state, forms, interactive admin tables, and dialogs. Tailwind CSS provides styling; Zod validates checkout and selected admin inputs.

## Request/data flows

- Public catalog pages create a Supabase server client and read active categories/products.
- The cart is client-side state persisted in browser storage; submitted product IDs and quantities are revalidated by the server and database during checkout.
- `POST /api/checkout` validates the request and abuse controls before invoking the governorate-aware checkout RPC. PostgreSQL recalculates prices and delivery, locks product rows, and records the order, line items, and stock movements atomically.
- `POST /api/track` calls `track_store_order`, which returns a minimal order summary only after matching the order number and phone.
- Admin routes verify the Supabase user and `profiles.role` in the protected layout. Sensitive server actions repeat the role check; RLS remains the database enforcement layer.
- Admin status changes call `admin_change_order_status`; cancellation and inventory restoration occur in the same database transaction.
- Admin product images use the `product-images` bucket. Category images use the `categories` bucket; bucket configuration and admin-only write policies are included in the readiness migration.

## Route inventory

| Route | Purpose | Access |
|---|---|---|
| `/` | Storefront home | Public |
| `/products` | Catalog/search/category selection | Public |
| `/products/[id]` | Product details | Public |
| `/cart` | Cart | Public |
| `/checkout` | Checkout form | Public |
| `/order-success` | Order confirmation | Public |
| `/track` | Phone/order-number tracking | Public |
| `/admin/login` | Administrator sign-in | Public |
| `/admin/dashboard` | Overview | Admin |
| `/admin/dashboard/products` | Product management | Admin |
| `/admin/dashboard/categories` | Category management | Admin |
| `/admin/dashboard/orders` | Orders and filters | Admin |
| `/admin/dashboard/orders/[id]` | Order detail/status history | Admin |
| `/admin/dashboard/inventory` | Stock and movement history | Admin |
| `/admin/dashboard/settings` | Store/account settings | Admin |

## Supabase clients

- `src/lib/supabase/client.ts`: browser SSR client using only public variables.
- `src/lib/supabase/server.ts`: server client bound to request cookies.
- `src/lib/supabase/proxy.ts` and `src/proxy.ts`: refresh/propagate auth cookies and claims.
- A `server-only` service-role client is used only for checkout and order-tracking RPCs after server-side abuse checks. Migration 005 restricts those function grants to `service_role`; configure the key only as a server-side secret and never add it to a `NEXT_PUBLIC_` variable.

## Database boundaries

The application depends on database constraints/RLS plus RPCs for sensitive multi-row operations. See [DATABASE.md](./DATABASE.md) for the verified schema and migration notes. Do not make production schema changes from a developer workspace; review and apply migrations through staging and the approved deployment process.

## Operational boundaries

- The readiness migration and two database bug-fix follow-ups have been verified on isolated staging only. Production migration history must be reconciled before any production rollout.
- French and Arabic catalogs are wired through `next-intl`, with locale persistence and RTL document direction. Full authenticated-admin and accessibility verification remains outstanding.
- Category uploads use server-side signature/size checks and managed-image cleanup in source; deployed Storage upload workflows still need E2E verification.
- Rate limiting and Turnstile are implemented in source. Live Redis/Turnstile behavior, trusted edge headers, monitoring, and staging browser workflows remain deployment gates.
