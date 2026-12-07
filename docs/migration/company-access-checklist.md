# Players Circle migration: company-access checklist

Target public launch: **February 1, 2027**.

This checklist separates work already possible from work that requires PlayersTV company access. Do not paste passwords, secret keys, tokens, connection strings, exports, or user records into chat. Use each provider's protected settings or a company-approved secret manager.

## Already completed without production access

- [x] Read-only source-code checkout inspected; the original project was not changed.
- [x] Supported migration route confirmed: export/restore into a new managed Supabase project, not removal or disconnection of Lovable Cloud.
- [x] Fan app remains disconnected and visibly pending real data; no new database or duplicate live event records were created.
- [x] Migration runbook and this access checklist prepared in the fan app repository.
- [ ] Live backend inventory verified against the actual source backend (company access required).
- [x] FanCircle architecture reviewed against Deron's engineering brief and documented as a separate feature-flagged workstream.

## 1. Supabase — company owner or authorized administrator

### Create and protect the destination

- [x] In the PlayersTV-owned Supabase organization, create a **new empty staging project**. FanCircle Staging is created with project ref `lzbqhvlrohxjujtnuyle`; region and PostgreSQL version still need recording by the authorized operator.
- [x] Do not create tables through the dashboard. The owner reports no application migrations yet; the read-only preflight must confirm the target is empty before the canonical migration creates the application schema.
- [ ] Give the migration engineer the minimum organization/project permissions needed for staging. Do not share your personal password.
- [ ] Confirm billing, backups, database compute, storage limits, and the maintenance window with the company owner.
- [ ] Keep the existing Lovable Cloud backend running and unchanged.

### Inventory the live source with the migration engineer

- [ ] Export schema/migration metadata and compare it with `docs/migration/source-backend-inventory.md`.
- [ ] Verify actual table, enum, extension, view, trigger, function, index, constraint, grant, role, and RLS-policy inventories.
- [ ] Verify **aggregate counts only** for application tables, auth users/identities, storage buckets/objects, and scheduled jobs; do not put user records in chat or GitHub.
- [ ] Export a names-only secret inventory. Secret values must be transferred directly into destination secrets by an authorized person.
- [ ] Record enabled auth providers, email/SMTP configuration, site URL, redirect URLs, token/session settings, and OAuth provider callback settings.
- [ ] Record storage bucket names, public/private status, object counts/sizes, policies, and changed-file strategy.
- [ ] Record external integrations, webhooks, scheduled jobs, Realtime settings, custom database settings, and any AI/connector dependencies.
- [ ] Have the security reviewer resolve the audited blockers before real fan writes: broad creator event policies versus staff-only approval, unauthenticated privileged public handlers, athlete/auth UUID semantics, browser-bundled admin credentials, and source-signed persisted media URLs.
- [ ] Verify whether live QR tickets are cryptographically signed; the source establishes unique ticket codes/check-in but not signed QR or Apple Wallet readiness.

### Configure staging after schema restore

- [ ] Enable the same required auth providers and configure provider credentials directly in Supabase and each provider's console.
- [ ] Add only staging/preview authentication site and redirect URLs at this stage.
- [ ] Configure company-approved SMTP before testing real sign-up, magic-link, invite, or password-reset email.
- [ ] Recreate required Edge Function secrets directly in **Edge Function Secrets**.
- [ ] Review restored database roles and grants before enabling application access.
- [ ] Keep destination scheduled jobs disabled until explicitly enabled for isolated staging tests; prevent duplicate execution with the source backend.
- [ ] Configure staging Realtime, database, API, storage, log, backup, and network settings deliberately; these are not all transferred by a logical export.

### Production tasks — only after staging acceptance

- [ ] Create and approve the production project, access controls, backups, monitoring, alerts, and rollback owner.
- [ ] Approve a write-pause window and the exact cutover/rollback time.
- [ ] Approve final auth/OAuth/SMTP/site/redirect settings and production secrets.
- [ ] Approve final DNS/domain changes and later retirement of old services. Do not remove Lovable Cloud as part of staging or initial cutover.

## 2. GitHub — repository owner plus migration engineer

### Company owner

- [ ] Ensure the source backend project and each application are connected to company-owned GitHub repositories through Git sync.
- [ ] Grant the migration engineer access to those repositories and the required Actions/settings permissions.
- [ ] Protect the production branch; require reviewed pull requests and successful checks.
- [ ] Create company-owned encrypted Actions secrets/variables for CI. Never commit `.env`, exports, credentials, auth data, or downloaded storage.
- [ ] Confirm who may approve staging and production deployment workflows.

### Migration engineer (Cursor)

- [ ] Create a dedicated migration branch; never rewrite published history.
- [ ] Reconcile Drizzle and legacy Supabase histories into one reviewed canonical baseline without editing migrations already applied to a live database.
- [ ] Add reproducible schema, data-count, foreign-key, sequence, storage-manifest, auth-identity, RLS, and workflow verification checks.
- [ ] Add CI for migration application, database linting, pgTAP/RLS tests, function tests, and application smoke tests.
- [ ] Review every schema diff before staging or production application.

## 3. Lovable — source-project editor/owner

- [ ] Keep the source backend enabled. **Do not choose Remove database and do not treat disconnect as migration.**
- [ ] In the source project, open **More → Database → Manage → Settings → Export project data → Database → Export → Start export**.
- [ ] When Lovable emails that the export is ready, download the `.backup` archive from **More → Storage**. If zipped, extract it locally. Store it in company-controlled encrypted storage outside GitHub.
- [ ] Download all source storage files before any future Cloud removal; exports stored in Cloud storage disappear if Cloud is removed.
- [ ] Provide aggregate live inventories and secret **names only** to the migration engineer through an approved channel.
- [ ] Do not change the source frontend, publish incomplete features, or modify live users for this preparation work.
- [ ] After staging validation, connect this separate fan experience through **Settings → General → External Supabase → Connect**. This option is for a project without an existing backend; the fan app currently has none.
- [ ] Update backend environment values only during the approved connection/cutover step. Browser values require a rebuild/redeployment.
- [ ] Keep the fan app unpublished unless the company separately approves publication.

## 4. Cursor / local migration environment — migration engineer

- [ ] Clone the company repositories and create the migration branch.
- [ ] Install a supported Supabase CLI, Docker-compatible runtime where required, and PostgreSQL client tools with **zstd support**.
- [ ] Verify `pg_restore --version` and inspect the archive using `pg_restore --list`; a build without zstd may list it but fail to restore data.
- [ ] Keep source and destination connection details in local protected environment files or a company secret manager, never in chat or the repository.
- [ ] Generate a selective restore list from the actual archive; do not blindly restore the full archive over initialized Supabase-managed schemas.
- [ ] Do not use `--clean` to suppress conflicts without a reviewed impact analysis.
- [ ] Reconcile migration-created seed rows with exported records before data restore.
- [ ] Run all staging validation and record sanitized evidence in the migration PR.
- [ ] Maintain a cutover log with timestamps, export identifier, destination project ref, operator, verification results, and rollback decision.

## 5. Vercel — team/project owner plus deployment engineer

- [ ] Create or identify separate Vercel projects for the fan experience and authorized internal apps; connect their company GitHub repositories.
- [ ] Use Preview or a protected custom staging environment first. Do not point the production domain at an incomplete migration.
- [ ] Set browser and server backend variables for the correct environment. For this TanStack Start app, include both the `VITE_SUPABASE_*` and server `SUPABASE_*` groups when connected.
- [ ] Add function/server secrets through Vercel's protected environment-variable UI; mark sensitive values as Secrets where supported.
- [ ] Redeploy after environment changes; existing deployments do not pick up changed values automatically.
- [ ] Verify SSR pages, server functions, auth callbacks, storage, RSVP/ticket flows, and scheduled-job endpoints on the test deployment.
- [ ] Configure access protection for staging/previews so migrated test data is not publicly exposed.
- [ ] Obtain explicit company approval before production deployment, domain switch, or public launch.

## Acceptance gates before production cutover

- [ ] Canonical migrations apply cleanly to a fresh empty staging database.
- [ ] Restored schema and live-source inventory match; all expected grants and RLS policies exist.
- [ ] Aggregate table/auth/storage counts reconcile, relationships are valid, and sequences advance correctly.
- [ ] Migrated test users preserve UUIDs and identities; old passwords work where supported, and all users must sign in again because sessions do not transfer.
- [ ] Anonymous, authenticated fan, athlete/manager, brand, staff/admin, and service-role access tests both allow and deny the intended operations.
- [ ] Event creation remains staff-approval gated; published events synchronize across fan community and Discover by one event ID.
- [ ] RSVP and waitlist capacity are atomic; duplicate/overflow attempts are rejected correctly.
- [ ] Signed QR tickets validate, reject tampering/replay as designed, and appear in the correct fan account.
- [ ] Authorized dashboards/reports agree with authoritative backend records; no demo totals are presented as real.
- [ ] Private/public storage access and migrated files work; no broken image or ticket-asset references remain.
- [ ] Functions, webhooks, emails, and jobs run once in staging with no duplicate source-side effects.
- [ ] Final write pause, delta storage copy, final restore, DNS switch, monitoring, and rollback have named owners and measured timing.

## Explicitly blocked pending company input

1. **Live verification:** actual identities, live records, bucket contents, secret names, scheduled jobs, and provider settings require authorized source-backend access.
2. **FanCircle implementation:** Deron's brief has been reviewed and the architecture is documented. Schema, UI, provider integration, and rollout remain separate and feature-flagged so they cannot block the core migration.
3. **Staging restore and fan connection:** FanCircle Staging is created; PlayersTV selected the currently connected repository for the baseline, already tracked here. Linking/application still requires ownership/sync and authorized access verification, live-source diff and restore-plan approval. The prepared schema package has not been linked or applied.
4. **Production cutover:** requires explicit approval, a tested rollback plan, and a controlled write pause; nothing in this preparation authorizes it.
