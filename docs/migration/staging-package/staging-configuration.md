# FanCircle Staging configuration inventory

This is a names-and-settings checklist, not evidence that the live source has been verified. Transfer values only through approved provider settings or the company secret manager.

## Authentication

- Reproduce the verified source email/password settings, password policy, token/session lifetime, MFA, CAPTCHA, rate limits, leaked-password protection, and email templates.
- The source supports Google through a Lovable Cloud Auth bridge. Implement and test a company-owned Supabase Google provider flow before replacing that bridge; do not assume the bridge transfers.
- Add the staging Supabase callback to the provider console and only approved staging/preview site and redirect URLs to Supabase. Keep source callbacks unchanged for rollback.
- Configure company-approved SMTP before testing sign-up, confirmation, magic link, invite, or password reset.
- Preserve auth UUIDs and identity links during the later selective data restore. Active sessions do not transfer.
- The source baseline includes an email-specific bootstrap-admin trigger. Preserve it only for source parity in this schema candidate; security must replace or constrain automatic admin assignment before general staging sign-up or fan writes.
- Resolve legacy browser/local-storage authentication before making any security-equivalence claim.

## Storage

| Bucket | Visibility | Included now | Still required |
| --- | --- | --- | --- |
| `circle-event-media` | Private | Bucket row and two source policy definitions | Verified limits/MIME settings, object bytes/metadata, authorization tests |
| `sponsor-logos` | Private | Bucket row and four source policy definitions | Verified limits/MIME settings, object bytes/metadata, authorization tests |

The six policies are distinct definitions on `storage.objects`; both buckets share some policy expressions. Database schema restore does not copy object content. Build a protected manifest, copy bytes, reconcile counts/sizes/checksums/content types, and replace persisted source-project signed URLs—including nested JSON values—with stable object keys or destination-controlled signing.

## Database functions, triggers, and schedules

- Canonical candidate: 22 public functions, 18 public triggers, two `auth.users` triggers, 94 public RLS policies, six application storage policies, and explicit table grants.
- Install `pg_cron`, but do not schedule `expire-brandfetch-artwork-cache` during schema restore. Recreate `17 3 * * *` only after the live source job, timezone, command, and staging isolation are verified.
- Review every function's execute grants, `SECURITY DEFINER` authorization, and search path. RLS does not make an incorrectly authorized public server handler safe.
- Resolve the audited creator-policy overlap so PlayersTV staff approval is an actual publication boundary before fan writes.

## Application-hosted backend services

The source has no checked-in Supabase Edge Functions tree. These ten TanStack Start handlers deploy with the application host: `athlete-ai`, `athlete-state`, `dashboard-state`, `experience-ai`, `instagram-auth`, `instagram-sync`, `snapshot-followers`, `youtube-auth`, `youtube-post`, and `youtube-sync`.

Add explicit caller authorization and payload validation to public privileged handlers before real writes. Test OAuth callbacks, idempotency, retries, logs, and failure behavior in staging without duplicate source-side effects.

## Configuration and secret names

Browser-safe values: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`, and `VITE_DAME_BIO_API_URL` where its external contract is approved.

Server-only values: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_PROJECT_ID`, `SUPABASE_SERVICE_ROLE_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `META_APP_ID`, `META_APP_SECRET`, `APP_ORIGIN`, `BRANDFETCH_API_KEY`, `LOVABLE_CRON_SECRET`, and `LOVABLE_CRON_SECRET_PREVIOUS` where still used.

Migration-only values: `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`, and the staging direct-connection settings. Keep them in the local protected shell or company secret manager, never in Git, CI logs, chat, screenshots, or Vercel browser variables.

`VITE_ADMIN_EXPORT_SECRET` is not a secret because Vite bundles it into browser code. Remove that trust model before staging acceptance. Review `LOVABLE_API_KEY`, managed connector credentials, `VITE_LOVABLE_CONNECTOR_LOGO_DEV_API_KEY`, and `VITE_BEEHIIV_URL` for replacement or deliberate retention when leaving managed services.

## Fan Experience connection remains held

Do not replace the fan app's disconnected stub or flip `BACKEND_CONNECTED` until schema/data restore, auth, storage, functions, RLS, and end-to-end event/RSVP/ticket tests pass. Do not publish the fan app as part of staging.
