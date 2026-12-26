# Content Security Policy validation

## Current state

The application has baseline security headers, but no Content Security Policy is configured. CSP is therefore **not implemented or validated**; do not describe the site as CSP-protected.

## Preview validation gate

1. Configure a staging/preview deployment with its own Supabase and Turnstile settings.
2. Inventory required origins from actual browser requests: same-origin assets, Supabase API/Auth/Storage, Cloudflare Turnstile, and any approved analytics.
3. Add a restrictive `Content-Security-Policy-Report-Only` header first, including an explicit `frame-ancestors` policy and appropriate `connect-src`, `img-src`, `script-src`, `style-src`, and `font-src` directives.
4. Exercise storefront navigation, image loading, checkout challenge, auth, admin CRUD, and error states on mobile and desktop. Inspect browser console and policy reports; do not use broad wildcards to silence violations.
5. Move to enforced CSP only after legitimate flows have no unexplained violations. Re-test Next.js scripts/styles and dynamic routes after each policy change.
6. Verify deployed response headers over HTTPS on preview, then obtain owner approval before production rollout.

No CSP header or browser Report-Only run was performed as part of this work.
