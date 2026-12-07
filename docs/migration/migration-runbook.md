# Players Circle company-owned backend migration runbook

Status: **preparation only**. Target public launch: **February 1, 2027**.

This runbook migrates the existing source backend into PlayersTV-owned managed Supabase infrastructure while preserving the source backend and live users. It does not authorize production changes, source removal, public deployment, frontend redesign, or disclosure of credentials.

## 0. Rules and ownership

- **Source:** the existing Lovable Cloud backend used by “Homecoming Gathering Guide.”
- **Destination:** a new, empty, PlayersTV-owned Supabase staging project; production is created/configured only after staging acceptance.
- **Applications:** the separate Players Circle Fan Experience now, followed by the separately governed Admin, Athlete Event Creator, and Brand Studio applications.
- **Canonical history:** one reviewed migration stream in the company GitHub repository. Do not apply both Drizzle and legacy Supabase versions of the same object.
- **Watch parties:** FanCircle remains a separate feature-flagged workstream and cannot block this migration. Its brief-based architecture is documented in `../fancircle/watch-party-architecture.md`; no schema or UI implementation is included here.
- **Secrets:** enter values only in approved provider/secret-manager interfaces. Chat, tickets, Git history, logs, screenshots, and migration evidence must contain names and non-secret identifiers only.
- **Safety:** do not use Lovable's **Remove database** operation. Disconnection is not migration. Do not add `pg_restore --clean` to suppress conflicts.

Official basis: [Lovable's managed-Supabase migration guide](https://docs.lovable.dev/tips-tricks/external-deployment-hosting#host-backend-and-data-on-a-managed-provider-supabase-example), [Supabase backup/restore guidance](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore), and [Vercel environment guidance](https://vercel.com/docs/environment-variables).

## 1. Preparation and evidence

### 1.1 Assign named owners

Record internally, without personal credentials:

| Role | Responsibility |
| --- | --- |
| Company approver | Approves staging, production, write pause, cutover, rollback, and retirement |
| Source operator | Performs Lovable export and live source inventory |
| Migration engineer | Reconciles migrations, restores staging, deploys functions, runs validation |
| Security reviewer | Reviews grants, RLS, auth, storage, functions, secrets, and test evidence |
| App owners | Validate fan, admin, creator, and reporting workflows |
| Deployment operator | Controls Vercel environments and DNS/domain switch |

### 1.2 Freeze a source revision

1. Connect/sync the source and fan app to their company GitHub repositories.
2. Record the source commit and migration filenames in the migration PR.
3. Create a dedicated migration branch. Do not rewrite published Git history or edit migrations already applied live.
4. Compare the checked-in schema with the live source. Resolve drift by additive, reviewed migrations; never silently rewrite history.

### 1.3 Complete the live inventory

Use `source-backend-inventory.md` as the source-code baseline. An authorized source operator must verify the live backend and attach **sanitized aggregate results**:

- schemas, tables, columns, enums, extensions, views, functions, triggers, indexes, constraints, sequences;
- roles, grants, RLS policies, and authentication/authorization helper functions;
- auth provider settings, aggregate user/identity counts, redirect/site URLs, SMTP/email settings;
- buckets, visibility, policies, object counts/bytes, and a protected object manifest;
- Edge/server functions, scheduled jobs, webhooks, Realtime and external integrations;
- names-only secrets inventory and every environment in which each name is required;
- aggregate application table counts and workflow status counts.

A source-code checkout cannot verify live identities, actual records, uploaded objects, secret names, provider settings, or enabled schedules. Those items remain company-access gates.

## 2. Reconcile one canonical migration process

**Prepared December 7, 2026:** the [FanCircle Staging schema restore package](staging-package/README.md) now contains the schema-only canonical candidate, exact source-history manifest/checksums, empty-target preflight, post-restore verifier, and secure connection steps for staging ref `lzbqhvlrohxjujtnuyle`. It is outside active migration folders in this fan app and has not been linked, dry-run, or applied. The company backend repository and live-source diff remain release gates.

For the audited source, use the December 2 baseline as the **candidate** structural starting point in its documented order—`public_schema.sql`, `auth_triggers.sql`, the two private buckets, then `storage_policies.sql`—only after comparing it with the live backend. Preserve the four Supabase and 22 Drizzle historical migrations as audit evidence; do not replay them over the consolidated baseline. Resolve drift and the source security blockers through new reviewed additive migrations in the company backend repository.

1. Read `drizzle/migrations/meta/_journal.json`, if present, and apply Drizzle entries only in that journal order. Drizzle files do **not** run through `supabase db push`.
2. Read `supabase/migrations/` in timestamp order and compare each object with the Drizzle/baseline definition.
3. Build a manifest classifying every historical item as **canonical**, **superseded**, **duplicate**, **legacy-only**, or **drift requiring review**.
4. Select one canonical Supabase migration stream for the new empty destination. Preserve old files in history; use a reviewed baseline/squash only in a new migration path that cannot accidentally rerun on the live source.
5. Include all required extensions, enums, tables, columns, constraints, indexes, functions, triggers, views, grants, RLS, buckets, and storage policies.
6. Every new `public` table must receive explicit Data API grants appropriate to its policies, RLS must be enabled, and least-privilege policies must be included in the same canonical change.
7. Roles belong in a dedicated role table with server-verifiable authorization; never trust client-stored roles.
8. Reconcile seed rows against exported live records before restore. Do not insert demo rows into company staging/production.
9. Apply the canonical migrations to a fresh local database and then fresh staging. A successful result must be repeatable from an empty database.
10. Run schema diff, database lint, and pgTAP/RLS tests. Any difference from the approved live inventory must be explained in the migration PR.

For a canonical Supabase migration stream, an authorized engineer runs these commands from the company backend repository after setting credentials locally:

```bash
npx supabase link --project-ref "$STAGING_PROJECT_REF"
npx supabase db push --remote --dry-run --skip-vault
# Apply only after the staging restore plan and verification checks are approved:
npx supabase db push --remote --skip-vault
npx supabase db diff --remote
npx supabase db lint --remote
```

`db diff --remote` requires the CLI's Docker-based shadow database. Do not run `db push` against the source project or production during preparation.

## 3. Create and restore staging

### 3.1 Create the empty destination

1. In the PlayersTV Supabase organization, create a staging project in the production-intended region with a strong database password stored by the company.
2. Record only non-secret metadata in the runbook evidence: project ref, region, PostgreSQL version, creation time, and owner.
3. Confirm required extensions and managed-service versions. Do not manually recreate application tables.
4. Apply the canonical migrations as above and verify the empty-schema result before importing data.

### 3.2 Export the source database

An authorized source operator performs these steps in the original Lovable project:

1. Open **More → Database → Manage → Settings**.
2. Under **Export project data**, choose **Export data → Database → Export → Start export**.
3. Wait for Lovable's completion email, then download the export from **More → Storage**.
4. Store it in company-controlled encrypted storage outside GitHub. Record its filename, timestamp, cryptographic checksum, and source commit—not its data—in the private cutover log.
5. If downloaded as `.zip`, extract the `.backup` locally. Keep the source backend running.

The export is a zstd-compressed PostgreSQL custom-format archive, not SQL for the dashboard. Lovable currently limits export cadence; plan the final export around that limit and measure rehearsal duration.

### 3.3 Inspect and selectively restore data

Run on an authorized migration machine with PostgreSQL tools built with zstd support. The environment variable values stay local.

```bash
pg_restore --version
pg_restore --list "$SOURCE_EXPORT" > source-archive.toc
```

1. Review `source-archive.toc` locally. It can contain sensitive object names; do not commit it.
2. Generate a reviewed selective restore list containing the required application `TABLE DATA`, auth user/identity data, required storage metadata, and sequence values. Exclude destination-managed DDL and unrelated/internal objects.
3. Account for managed `auth`, `storage`, `extensions`, role, and extension objects already initialized by Supabase and for application schema already created by migrations.
4. Reconcile duplicate seed/config rows before restore. Never “solve” conflicts with `--clean`.
5. Restore into **staging only**, stopping on the first error:

```bash
pg_restore \
  --dbname="$STAGING_DATABASE_URL" \
  --data-only \
  --no-owner \
  --no-privileges \
  --exit-on-error \
  --use-list=restore-data.list \
  "$SOURCE_EXPORT"
```

6. If the reviewed archive requires a different dependency order, encode that order in the selective list and document why. Do not disable triggers or constraints globally without security review and a verified re-enable/check step.
7. Verify sequence values are included so newly inserted records cannot reuse existing IDs.
8. On failure, stop and diagnose. Do not rerun a partial data load over itself; recreate the approved empty staging schema or use a separately reviewed recovery plan.

### 3.4 Verify records and identities without exposing them

- Compare aggregate row counts per table with the source at export time.
- Compare primary/foreign-key counts, orphaned records, duplicate natural keys, workflow status counts, and event/RSVP/ticket relationships.
- Verify every migrated auth UUID remains identical in `auth.users`, its `auth.identities` rows, and dependent public tables. Never recreate users through an API that assigns new UUIDs.
- Compare identity counts by provider and user-linkage counts, without printing emails, password hashes, tokens, or identity data.
- Confirm restored password hashes allow a controlled migrated test account to sign in with its existing password. Active sessions do not transfer; require a fresh sign-in and communicate this before cutover.
- If auth accounts cannot be restored, use the documented password-reset fallback rather than inventing passwords.
- Insert and delete a dedicated staging test record to prove defaults, constraints, triggers, grants, and sequences work.

## 4. Migrate storage assets

1. Create buckets through canonical migrations, preserving names, public/private status, allowed MIME types, size limits, and policies.
2. Download source files from **More → Storage** before any future Cloud removal. For bulk transfer, an authorized engineer may use Supabase's S3-compatible storage tooling and a protected object manifest.
3. Preserve bucket and object keys exactly so database references, images, ticket assets, and signed URLs continue to resolve. The source stores five-year signed event-media URLs; inventory and replace source-project/signature-bound URLs—including values nested in JSON—with stable object keys or destination-controlled signing before cutover.
4. Decide explicitly whether storage metadata comes from the selective database restore or destination Storage API/S3 writes; avoid duplicate metadata creation. Do not hand-edit Supabase-managed storage tables.
5. Copy object bytes into matching destination buckets and reconcile bucket, key, size, checksum/ETag where available, content type, and aggregate object counts.
6. Repeat a delta manifest before final cutover so files changed after the first copy are included.
7. Test anonymous/public reads where intended, authenticated owner reads, staff reads, signed URL expiry, uploads, updates, and denied cross-user access.

References: [Supabase object downloads](https://supabase.com/docs/guides/storage/management/download-objects) and [S3 compatibility](https://supabase.com/docs/guides/storage/s3/compatibility).

## 5. Reconfigure authentication and environment settings

1. In staging **Authentication → Sign In / Providers**, enable and configure every source provider used by the apps.
2. At each OAuth provider, add the new Supabase callback URL; retain old callbacks until cutover/rollback is complete.
3. Add only approved Vercel preview/staging and Lovable preview URLs to Supabase site/redirect allowlists during staging.
4. Recreate email templates and configure company-approved custom SMTP. Test sign-up, confirmation, magic link, invite, password reset, and redirect destination using test accounts.
5. Recreate token/session, password, MFA, CAPTCHA, rate-limit, and leaked-password settings according to the approved source inventory and security policy.
6. Recreate function/server secrets by name directly in the destination. Never assume database export includes Lovable secrets, app connector connections, AI access, OAuth credentials, or provider settings.
7. Replace app-connector and managed AI calls that will no longer run through Lovable; inventory and test each replacement before cutover.

## 6. Deploy backend functions and scheduled work

1. The audited source has **no checked-in `supabase/functions/` tree**. Its ten routed services (`athlete-ai`, `athlete-state`, `dashboard-state`, `experience-ai`, `instagram-auth`, `instagram-sync`, `snapshot-followers`, `youtube-auth`, `youtube-post`, `youtube-sync`) are TanStack Start handlers and deploy with their Vercel app, not through `supabase functions deploy`.
2. If the verified live inventory later identifies Edge Functions or a reviewed migration adds them, deploy those after secrets are set with `npx supabase functions deploy`; do not invent Edge Functions for the existing TanStack handlers.
3. Verify authorization inside every public route/function, especially `/api/public/fn/$` and routes bypassing app authentication. The audit found athlete/dashboard handlers using service-role access without visible caller/ownership checks; block staging equivalence until fixed and negatively tested. Never expose service-role credentials to a browser.
4. Recreate the verified `expire-brandfetch-artwork-cache` schedule (`17 3 * * *`) if absent after restore, using reviewed `cron.schedule` SQL and the confirmed source timezone. Inventory any other live schedules separately.
5. Keep schedules disabled until the staging test window. Ensure source and destination cannot both charge, email, issue tickets, or otherwise perform the same live operation.
6. Test function authentication, payload validation, failure handling, idempotency, retries, logs, OAuth callbacks and scheduled execution using staging-only integrations.

## 7. Test roles, RLS, and security

Use `supabase test db` with pgTAP and application integration tests. Each rule needs both an allow and a deny assertion.

- anonymous visitor: only explicitly public published content;
- authenticated fan: own profile, own RSVPs/tickets, allowed event reads and writes;
- athlete/manager: own permitted drafts and submissions, never staff-only approval;
- staff/admin: approval and authorized moderation/reporting through server-verified roles;
- brand: only authorized sponsorship assets/proposals/reports;
- service role: server-only privileged operations, never exposed to anon/authenticated clients;
- storage: bucket/object policies mirror the same access boundaries.

Also run database lint, function tests, dependency scanning, secret scanning, authorization tests, and negative tests for cross-user/cross-athlete/cross-brand access. Do not change a policy merely to make a test pass; reconcile the intended rule with the security reviewer.

References: [Supabase RLS testing](https://supabase.com/docs/guides/database/postgres/testing-row-level-security) and [testing/linting](https://supabase.com/docs/guides/local-development/cli/testing-and-linting).

## 8. Connect the separate Fan Experience to staging

Perform only after the staging schema, records, auth, storage, functions, and RLS tests pass.

1. In this fan app project (which has no backend), a company editor opens **Settings → General → External Supabase → Connect** and selects the PlayersTV staging project after linking the Supabase organization to the Lovable workspace.
2. Configure the fan app's backend contract and replace the deliberate disconnected stub only in a reviewed migration branch. Flip `BACKEND_CONNECTED` only when real reads/writes are actually available.
3. Set browser `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `VITE_SUPABASE_PROJECT_ID`; set server `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_PROJECT_ID` for the TanStack Start server.
4. Keep publishable keys publishable and all privileged keys server-side. Rebuild/redeploy after changing browser values.
5. Preserve the existing frontend design, sponsored cards, athlete profiles, animations, RSVP and ticket screens. Remove design-preview/demo treatment only when authoritative records replace it.
6. Do not publish the fan app as part of staging connection.

## 9. Verify event, approval, RSVP, QR ticket, and dashboard synchronization

Run this as one controlled end-to-end staging scenario with dedicated test users:

1. Athlete/manager creates an event draft and submits it.
2. Confirm it is absent from fan community/Discover before PlayersTV staff approval.
3. Staff approves/publishes it; confirm one authoritative event ID appears in both fan views with the same capacity and seat counts.
4. Fan signs in through the migrated auth provider, returns to the intended event, and RSVPs.
5. Test duplicate RSVP, cancellation/re-RSVP, capacity boundary, concurrent final-seat attempts, waitlist promotion, and unauthorized edits.
6. Issue a signed QR ticket through the authoritative server workflow; confirm it belongs to the same fan/event/RSVP and appears after refresh/sign-in.
7. Validate the QR through the intended scanner/server path; test invalid signature, wrong event, cancellation, and replay according to the approved ticket policy.
8. Confirm authorized admin/creator dashboards and reports read the same backend records and totals. Confirm unauthorized roles cannot read or mutate them.
9. Confirm sponsor/brand experiences receive only authorized data and no invented sponsor confirmation, payment, attendance, or audience totals.
10. Capture sanitized test evidence in the PR and obtain company acceptance.

## 10. Production cutover

Production requires separate written approval. The rehearsal must have measured export, restore, storage-copy, validation, and DNS/application switching times.

1. Freeze approved schema/application revisions and confirm monitoring, backups, support coverage, and rollback owners.
2. Announce the maintenance window and required fresh sign-in.
3. Pause user writes, scheduled jobs, webhooks, admin writes, uploads, and integrations at the agreed time; verify the pause.
4. Request the final source export (respecting Lovable's export cadence) and copy changed storage files.
5. Build the approved production schema from the canonical migrations and restore the final selective data into the empty destination. Do not layer the final export over an earlier populated copy.
6. Re-run counts, identity, sequence, relationship, RLS, storage, function, and workflow gates.
7. Configure production auth/OAuth/SMTP/redirects/secrets and production Vercel environment variables; redeploy.
8. Point internal apps and the fan experience at production, then switch the custom domain/traffic only after smoke tests pass.
9. Keep the old backend intact and monitoring both systems. Reopen writes only when the go decision is recorded.
10. Unpublish old public addresses only when separately approved; never remove the old database during this step.

## 11. Rollback

Rollback is simplest before new production writes are accepted.

1. Record the triggering failure, timestamp, operator, and whether destination writes occurred.
2. Pause destination writes/jobs/webhooks immediately.
3. Restore approved application environment values and DNS/domain routing to the source; redeploy/rebuild as needed.
4. Re-enable source schedules/integrations once and verify the source is authoritative again.
5. If any destination writes occurred, stop and execute a separately reviewed reverse-delta plan before reopening source writes. Never silently discard them.
6. Communicate fresh sign-in requirements and verify a source-side event/RSVP/ticket read and write.
7. Preserve destination logs and state for diagnosis. Do not delete either backend as part of rollback.

## 12. Old-service retirement — separate later approval

Only after sustained production validation and a company-approved retention period:

1. Verify final exports, storage manifests, backups, and audit evidence are stored outside Lovable Cloud.
2. Export/download everything needed before Cloud removal; Cloud-stored exports become inaccessible when removed.
3. Obtain explicit approval before removing the source database, disconnecting Git sync, deleting projects, changing subscriptions, or retiring old services.
4. Remember that **Remove database permanently deletes the source database, backups, users, and storage files**. It is never a migration step.

## First task safe to implement now

The first safe task is the **read-only source migration inventory and canonical-history reconciliation**, plus this staging runbook and company checklist. It uses only the source snapshot, creates no backend, touches no live users, and produces the manifest needed for the first empty staging restore. Actual live verification, export, restore, and fan connection remain gated on company access.
