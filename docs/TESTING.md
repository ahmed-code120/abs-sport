# Testing

## Current state

The project has unit-test and Playwright smoke-test scripts. Unit tests cover checkout preview math, order-filter parsing, aggregate-response validation, and image-signature/size checks. The configured unit suite currently passes 11 tests. Playwright requires an isolated staging deployment or explicitly supplied staging Supabase settings; E2E tests have not been run here. A prior 390px browser check covered French home/catalog/cart and the public mobile menu. These checks do not prove the database quality gates below.

## Required static checks

```sh
npm test
npm run typecheck
npm run lint
npm run build
npm audit
```

Run all five on the final candidate and record the actual output. Do not treat a successful compile as an E2E or database test.

## Safe test layers to add

- **Unit:** currency/price/delivery calculation, threshold/minimum rules, status transitions, input schemas, image signatures, locale/RTL helpers.
- **Integration (staging only):** Supabase server client, admin authorization, product/category CRUD, inventory movements, checkout, order history, cancellation, Storage.
- **E2E (isolated test account/data):** catalog/cart/checkout/tracking and the admin order/product/category/inventory workflows. Never point destructive tests at production.

## Critical workflow

On staging, create a product with stock; confirm it appears in the storefront; add it to cart; verify checkout uses database price and server-calculated delivery; assert one order, line item, stock deduction, and stock movement; update status and inspect history; cancel once and assert exact stock restoration; attempt a second cancellation and assert no additional movement; confirm tracking returns the current status for the matching phone only.

## Responsive/accessibility matrix

Check 320, 360, 375, 390, 430, 768, 1024, 1280, and 1440 CSS pixels in French LTR and Arabic RTL. Cover storefront and admin navigation, lists/tables, forms, dialogs, touch targets, focus indication, labels, keyboard navigation, and horizontal overflow. Test screen-reader dialog naming/focus return and reduced-motion behavior.

## Currently unverified

- Playwright E2E against an isolated staging deployment.
- Aggregate RPC and order pagination with more than 100 staging orders.
- Real product/order mutation and storage operations in staging.
- Concurrent checkout/oversell resistance and cancellation idempotency.
- Arabic language/RTL (not implemented).
- Admin route mobile/accessibility matrix.
- Vercel preview/deployment and production headers.
