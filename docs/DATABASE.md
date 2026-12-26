# Database and Supabase

## Verified public schema

Read-only inspection of the linked project found these application tables:

- `products`: bilingual name/description, SKU, numeric price, stock, low-stock threshold, image URL, active flag, optional category.
- `categories`: bilingual names, unique slug, image URL, active flag.
- `profiles`: auth user ID, full name, role constrained to `admin`.
- `orders`: unique order number, customer name, `phone`, `city`, `address`, notes, constrained status/payment method, numeric subtotal/delivery/total, timestamps.
- `order_items`: order FK, nullable product FK, product name snapshot, numeric unit/line amounts, positive quantity.
- `stock_movements`: nullable product/order refs, non-zero signed quantity, constrained movement type, optional actor/reason.
- `order_status_history`: order FK, old/new status and actor/timestamp.
- `store_settings`: singleton ID, Arabic/French settings, TND delivery values, default locale (`ar`/`fr`), delivery/payment/order settings.

All eight tables had RLS enabled in the inspected database. Products/categories have public active-row read policies; administrative writes and customer/order data are protected by admin policies. The local schema migration may coexist with legacy policies: PostgreSQL permissive policies combine with OR semantics, so inspect the complete policy set after every migration.

## RPCs inspected

- `create_store_order`: public checkout; validates inputs/quantities, locks product rows in stable order, reads server-side prices/settings, calculates totals, inserts order/items/history, deducts stock, and records movements in one transaction.
- `track_store_order`: public, narrow order status/total/timestamps after matching order number and phone.
- `get_public_storefront_settings`: public, narrow storefront/delivery configuration.
- `admin_change_order_status`: admin-gated transition under an order row lock; cancellation requires a reason and restores stock/adds movements/history atomically.
- `adjust_product_stock(uuid,text,integer)`: admin-gated current inventory operation; transactionally changes stock and writes a movement.
- A legacy overload `adjust_product_stock(uuid,integer)` also exists in the linked database. It checks authentication/admin status but is not referenced by current application source; its anonymous execute grant should be removed.

Supabase checks warn about anonymously executable `SECURITY DEFINER` functions. Public checkout/tracking/settings are intended; their output and grants must remain narrow. `is_admin()` is a boolean helper and should not be exposed to anonymous callers. A phone-only checkout throttle can be evaded by changing the supplied phone number.

## Migration history and deployment order

Local migration files:

1. `202612260001_abs_sport_store.sql` — additive foundation, intended for a compatible existing base schema.
2. `202612260002_live_schema_alignment.sql` — aligns the app with live order/stock columns and defines core RPCs/policies/product image storage.
3. `202612260003_stock_movement_types.sql` — normalizes movement values and constrains supported types.
4. `202612260004_product_image_storage.sql` — configures `product-images`.
5. `202612260005_readiness_hardening.sql` — prepared in the worktree; narrows anon grants, restricts legacy helper calls, creates the admin aggregate RPC, and configures the `categories` bucket.

The linked project records migrations 002–004 as `live_schema_alignment`, `stock_movement_types`, and `product_image_storage`; the foundation migration is not listed as applied because the base schema predates it. The linked project has both `product-images` and `categories` public buckets (5 MiB image allowlists). Migration 005 adds reproducible category bucket creation to the local chain, but remains pending.

Migration 5 has **not** been applied or tested against a staging clone. Its status must remain pending until an administrator reviews and validates it. The current dashboard and order-statistics pages call its aggregate RPC, so this application version requires migration 005 to be approved and applied to the target database before deployment.

**Do not run these SQL files blindly on an existing database.** Back up first, inspect schema/policies, test every migration against a staging clone, compare resulting grants/policies, run application integration tests, then obtain explicit production approval.

## Required staging checks

1. Compare tables, constraints, RPC signatures, grants, policies, and bucket settings with this document.
2. Verify a non-admin authenticated user cannot read orders/profiles or mutate products, settings, stock, or status.
3. Verify anonymous users can read only active storefront data and cannot read customer tables.
4. Verify image upload/update/delete is admin-only and public reads are limited to public image buckets.
5. Test concurrent checkout for the same final stock unit; only one order may succeed.
6. Cancel an eligible order twice; only the first valid transition may restore stock.
7. Test product/category deletion and image replacement while preserving historical order snapshots.

## Integrity notes

The product FK in order items and stock movements is nullable with `ON DELETE SET NULL`; this preserves historical snapshots/audit records. Do not remove the product-name/price snapshots. Numeric currency values use TND precision in the inspected schema. Recheck all constraints and effective grants after any migration.
