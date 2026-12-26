# Architecture

## Runtime

ABS SPORT uses the Next.js 16 App Router with React Server Components by default. Client Components are used for cart state, forms, interactive admin tables, and dialogs. Tailwind CSS provides styling; Zod validates checkout and selected admin inputs.

## Request/data flows

- Public catalog pages create a Supabase server client and read active categories/products.
- The cart is client-side state persisted in browser storage; submitted product IDs and quantities are revalidated by the database during checkout.
- `placeOrder` validates the form/cart and calls `create_store_order`. PostgreSQL recalculates prices and delivery, locks product rows, and records the order and stock movements atomically.
- `trackOrder` calls `track_store_order`, which returns a minimal order summary only after matching the order number and phone.
- Admin routes verify the Supabase user and `profiles.role` in the protected layout. Sensitive server actions repeat the role check; RLS remains the database enforcement layer.
- Admin status changes call `admin_change_order_status`; cancellation and inventory restoration occur in the same database transaction.
- Admin product images use the `product-images` bucket. Category images use `categories`; the latter bucket must be added to the reproducible local migration chain.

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

## Worktree changes and remaining gaps

- The orders route now validates query filters, applies status/search/date filters in PostgreSQL, and provides URL-based pagination. The route uses 20 records per page.
- `get_admin_dashboard_statistics()` is used by the dashboard code and defined in `202612260005_readiness_hardening.sql`; because that migration is not applied, deploy this application change only after staging migration verification.
- The new migration also adds the missing reproducible `categories` bucket setup and narrows anonymous table/function grants. It is prepared only and has not been applied.
- `next-intl` is installed but not configured; UI locale is currently French-only.
- Category uploads still need server-side file signature validation and safe old-image cleanup.
- There is no repository test runner/configuration or error-monitoring integration.
