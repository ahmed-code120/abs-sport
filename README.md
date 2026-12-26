# ABS SPORT — Storefront & Admin

Next.js 16 App Router + TypeScript + Tailwind CSS v4 + Supabase.

## Requirements
- Node.js `^20.19.0`, `^22.12.0`, or `>=24.0.0`
- Supabase project
- Public Supabase URL and publishable/anon key

## Environment
Create `.env.local` from `.env.example` and fill in your own values:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Never put a service-role key in a `NEXT_PUBLIC_` variable or commit secrets.

## Setup
```bash
npm install
npm run dev
```

## Supabase database
The app uses the Supabase URL and publishable key in `.env.local`. Keep that file private and never put a service-role key in a `NEXT_PUBLIC_` variable.

The connected project already has its core tables. The current schema-alignment migrations are:

- `supabase/migrations/202612260002_live_schema_alignment.sql` — order, stock, storefront settings, and safe product-history references.
- `supabase/migrations/202612260003_stock_movement_types.sql` — aligns stock movement values with the database constraint.
- `supabase/migrations/202612260004_product_image_storage.sql` — creates the public product image bucket with admin-only write access.
- `supabase/migrations/202612260005_readiness_hardening.sql` — prepared locally; adds admin-only aggregate statistics, least-privilege grants, and reproducible category image storage. **Not applied to any database.** Review and test on staging first.

The connected project records the three alignment migrations (`202612260002` through `202612260004`) as applied. The legacy foundation migration (`202612260001_abs_sport_store.sql`) assumes core tables already exist and is not recorded as applied there. For a separate project, back up the database, inspect the base schema, and test the required migrations against staging before any production change. Do not apply `202612260005` to production without explicit review and approval.

Create an admin user in Supabase Auth, then create/update the matching `profiles` row with `role = 'admin'`.

## Main routes
- `/` storefront home
- `/products` catalogue
- `/products/[id]` product details
- `/cart` cart
- `/checkout` customer checkout
- `/track` order tracking
- `/admin/login` administrator sign-in
- `/admin/dashboard` admin overview

## Checks
```bash
npm run typecheck
npm run lint
npm test
npm run build
npm audit
```

## Engineering documentation

- [Production readiness audit](./docs/PRODUCTION_READINESS_AUDIT.md)
- [Architecture](./docs/ARCHITECTURE.md)
- [Database and Supabase](./docs/DATABASE.md)
- [Security](./docs/SECURITY.md)
- [Testing strategy](./docs/TESTING.md)
- [Deployment handoff](./docs/DEPLOYMENT.md)

## Important production checklist
- Apply and test the migration in a staging Supabase project first.
- Confirm RLS policies on all existing tables, especially `orders` and `order_items`.
- Configure the `product-images` public Storage bucket via the migration.
- Add a real privacy policy, terms, delivery/returns policy and customer-support contact before launch.
- Configure a custom domain and production environment variables in Vercel.
- Arabic localization/RTL, staging workflow tests, abuse protection, CSP preview validation, client-approved legal/support information, and approval/testing of migration 005 remain production gates. See the audit for evidence and verification steps.
