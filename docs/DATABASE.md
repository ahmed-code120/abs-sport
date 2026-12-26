# Database and Supabase

## Verified public schema

Read-only inspection of the owner-confirmed isolated staging project found these application tables:

- `products`: bilingual name/description, SKU, numeric price, stock, low-stock threshold, image URL, active flag, optional category.
- `categories`: bilingual names, unique slug, image URL, active flag.
- `profiles`: auth user ID, full name, role constrained to `admin`.
- `orders`: unique order number, customer name, `phone`, `city`, `address`, nullable canonical `customer_governorate`, notes, constrained status/payment method, numeric subtotal/delivery/total, timestamps. Existing city/address values are not rewritten; the governorate is populated only for newly created orders after migration 005.
- `order_items`: order FK, nullable product FK, product name snapshot, numeric unit/line amounts, positive quantity.
- `stock_movements`: nullable product/order refs, non-zero signed quantity, constrained movement type, optional actor/reason.
- `order_status_history`: order FK, old/new status and actor/timestamp.
- `store_settings`: singleton ID, Arabic/French settings, TND delivery values, default locale (`ar`/`fr`), delivery/payment/order settings.

All eight tables had RLS enabled in the inspected database. Products/categories have public active-row read policies; administrative writes and customer/order data are protected by admin policies. The local schema migration may coexist with legacy policies: PostgreSQL permissive policies combine with OR semantics, so inspect the complete policy set after every migration.

## RPCs inspected

- `create_store_order`: transactional order-creation routine invoked by the server-side checkout path under the current restricted grants; validates inputs/quantities, locks product rows in stable order, reads server-side prices/settings, calculates totals, inserts order/items/history, deducts stock, and records movements in one transaction.
- `create_store_order_with_governorate`: server-only wrapper added by migration 005 and fixed by migration 007. It validates one of the 24 canonical IDs, calls the existing transactional checkout RPC, and records the governorate on that order in the same transaction.
- `track_store_order`: restricted server-side RPC returning narrow order status/total/timestamps only after matching order number and phone.
- `get_public_storefront_settings`: public, narrow storefront/delivery configuration.
- `admin_change_order_status`: admin-gated transition under an order row lock; cancellation requires a reason and restores stock/adds movements/history atomically.
- `adjust_product_stock(uuid,text,integer)`: admin-gated current inventory operation; transactionally changes stock and writes a movement.
- A legacy overload `adjust_product_stock(uuid,integer)` also exists in the linked database. It checks authentication/admin status but is not referenced by current application source; its anonymous execute grant should be removed.

Supabase checks warn about anonymously executable `SECURITY DEFINER` functions. Public storefront settings remain narrow; checkout and tracking RPCs are restricted to `service_role` by the readiness migration. Review all legacy function grants before deployment. `is_admin()` is a boolean helper and should not be exposed to anonymous callers. A phone-only checkout throttle can be evaded by changing the supplied phone number.

## Migration history and deployment order

Local migration files:

1. `202612260001_abs_sport_store.sql` — additive foundation, intended for a compatible existing base schema.
2. `202612260002_live_schema_alignment.sql` — aligns the app with live order/stock columns and defines core RPCs/policies/product image storage.
3. `202612260003_stock_movement_types.sql` — normalizes movement values and constrains supported types.
4. `202612260004_product_image_storage.sql` — configures `product-images`.
5. `20261226162143_readiness_hardening.sql` — applied to owner-confirmed staging; adds nullable canonical governorate storage, the service-only governorate-aware checkout wrapper, narrower API-role grants, the admin aggregate RPC, and the `categories` bucket setup.
6. `20261226162652_qualify_pgcrypto_order_number.sql` — fixes order-number generation to call `extensions.gen_random_bytes`, matching the installed pgcrypto schema.
7. `20261226162814_fix_governorate_rpc_ambiguity.sql` — qualifies the orders-table column used by the governorate wrapper to avoid collision with its output variable.

The staging project records the three readiness migrations listed above after the existing alignment migrations. The foundation migration is not listed because the base schema predates it. The staging project has both `product-images` and `categories` public buckets (5 MiB image allowlists). The older local migrations 001–004 still have filenames that differ from the observed remote timestamps; do not run `supabase db push` against an existing target until that older history is reconciled without fabricating records.

The readiness migration and two evidence-driven fixes have been applied only to the owner-confirmed staging project. A rollback-clean staging transaction verified checkout, canonical governorate persistence, stock deduction, tracking, one cancellation/restoration, rejection of duplicate cancellation, and fixture cleanup. Production remains untouched. Full browser/API E2E and production migration approval remain outstanding.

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
