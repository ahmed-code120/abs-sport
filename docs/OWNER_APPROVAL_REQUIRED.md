# Owner approval and information required

The following items cannot be truthfully finalized from repository access alone. No legal claims or business contact information have been invented.

## Staging and deployment

- Provide or authorize a dedicated Supabase staging project and identify its project reference as non-production.
- Provide staging-only public Supabase URL/publishable key and a dedicated admin/customer test account. Do not send production secrets in chat.
- Provide a staging Vercel preview URL or authorize its creation.
- Confirm production domain, production Supabase project reference, deployment owner, backup contact, and rollback authority.
- Review and explicitly approve migration 005 for production only after its staging test report is complete.

## Abuse protection

- Create Cloudflare Turnstile site and secret keys; configure the site key as `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and the secret as server-only `TURNSTILE_SECRET_KEY`.
- Provision shared Redis/Upstash credentials for distributed rate limiting: `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, and a randomly generated server-only `RATE_LIMIT_HASH_SECRET`.
- Configure and verify the trusted client-IP header at the production edge. Never accept arbitrary forwarded headers from an untrusted direct origin.
- Confirm owner policy for rate thresholds and expected customer-facing retry behavior.

## Legal and customer support

Supply client-approved:

- Legal company name and registration/jurisdiction details, if applicable.
- Privacy contact and approved privacy-policy text.
- Approved terms and conditions.
- Actual delivery areas, fees, time estimates, and approved delivery-policy text.
- Actual returns/exchanges/refund rules and approved policy text.
- Support email, phone, business address, and support hours, if they should be public.

Until supplied and approved, legal/support routes must not be presented as complete. No placeholder policy page has been published.

## Security and operations

- Enable leaked-password protection and confirm password/session policy in Supabase Auth.
- Approve a CSP after preview Report-Only verification.
- Configure edge/WAF rate limiting and confirm the origin is not directly reachable around the trusted proxy.
- Confirm backup retention, restore owner, and a successful restore drill.
