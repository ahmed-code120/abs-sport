# Testing

## Test layers

- **Vitest unit tests** cover checkout preview calculations, order-filter parsing, dashboard aggregate validation/fallback behavior, image signatures and limits, Supabase environment validation, locale catalogs, Tunisian governorates, request validation, rate limiting, and HTTP error behavior.
- **Playwright browser tests** cover storefront rendering and overflow across French/Arabic locales and target widths, mobile navigation, anonymous admin redirects, login responsiveness, all governorate options, and checkout form behavior.
- **Staging database checks** have used rollback-clean SQL transactions for order creation, canonical governorate persistence, inventory deduction, tracking, cancellation, exactly-once restoration, and fixture cleanup.

At this repository checkpoint, `npm test` passes 41 tests across 10 files and the local Playwright suite passes 7 tests. Checkout browser tests mock the API; they do not create an order. The staging SQL transaction is separate from the automated browser suite.

## Quality commands

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
npm audit
```

Run Playwright only against a local app or a verified isolated staging deployment. Mutation tests must use dedicated fixtures and must never target production.

## Remaining coverage

- Authenticated staging workflows for admin CRUD, category/product image uploads, settings, and pagination.
- Real distributed Redis concurrency/outage behavior and deployed Turnstile verification.
- Concurrent checkout against limited inventory and post-cancellation integrity in a repeatable automated test.
- Full accessibility testing for keyboard focus, dialogs, labels/error announcements, contrast, and screen-reader behavior.
- Preview CSP validation across Supabase Auth/Storage, Turnstile, product images, and all application routes.

Local compilation and mocked E2E do not establish production or full staging readiness.
