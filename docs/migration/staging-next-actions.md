# FanCircle — exact staging next actions

**December 7, 2026 · Product direction approved; database restore and production deployment not authorized.**

FanCircle is the primary consumer platform. Player Circle belongs inside Discover. Preserve the athlete event system, premium event designs, Athlete Event Creator, PlayersTV Admin and Brand Studio. Work order: staging reconstruction → verified consumer connection → real social foundation → unified Discover → separately approved direct-restaurant watch-party pilot. No paid Host membership, commissions, sports betting or other monetization work is started.

## Current status — what is and is not verified

- **Prepared and committed locally:** schema-only baseline candidate, source-history filename/hash manifest, empty-target preflight, schema verifier, configuration checklist and restore runbook. They are in the selected current repository under `docs/migration/staging-package/`, outside active migration paths.
- **Source-code inventory:** 38 public tables, 22 public SQL functions, 18 public triggers, 94 public policies, two Auth triggers, two private buckets and six storage policies. Four historical Supabase migrations and 22 Drizzle migrations were inventoried.
- **Not verified:** actual live source schema/migration ledgers, company GitHub ownership/sync, current staging state, Auth/provider settings, storage objects and real fan workflows. Staging ref `lzbqhvlrohxjujtnuyle` and its empty/healthy status are company-supplied, not a successful database inspection here.
- **Important history distinction:** filenames and hashes are committed, but the original 26 historical migration files and journal are not archived in this fan repository. Archive the reviewed source files as audit evidence before calling its migration-history preservation complete; never replay them together with the consolidated baseline.
- The app is still disconnected. No migration was linked or applied, no production deployment was made, and no current users/records were modified.

## 1. What remains to complete the staging schema restore

| Order | Remaining work | Who / evidence needed |
| --- | --- | --- |
| 1 | Confirm the selected repository is owned by PlayersTV and synchronized | Project owner supplies Git settings/repository evidence; see section 2. |
| 2 | Complete authorized **read-only** live-source inventory | Company source operator runs `docs/migration/live-inventory.sql` in an approved low-impact window and privately captures normalized schema/migration ledgers. Exact table counts can be expensive; approve the window. |
| 3 | Reconcile source drift with the baseline | Migration engineer compares tables, column/default/type definitions, enums, FK/unique/check constraints, indexes, sequences, grants, effective RLS, function signatures/bodies/execute grants/search paths, triggers, extensions, Auth triggers and storage policies. Compare both migration ledgers, not just filenames. Record every difference and disposition. |
| 4 | Preserve original migration evidence | Archive reviewed original SQL files, baseline source files and Drizzle journal in a clearly **audit-only** directory in the selected repository; verify hashes and scan for secrets/private data. Hashes alone are not source history. |
| 5 | Finish the reproducible restore package | Final reviewed schema-only baseline, transformation notes, file hash, tool versions, managed-schema compatibility, grant/access matrix, preflight and verification plan. Keep public schema, Auth triggers and storage setup order explicit; exclude users, application rows, object bytes and active jobs. |
| 6 | Prove tooling/preflight works before application | Authorized engineer connects only to FanCircle Staging with protected local credentials, checks name/org/ref, remote ledger and empty-target preflight; performs a dry run. Resolve missing optional schema/table handling or CLI/version issues before declaring the plan ready. |
| 7 | Review and explicitly approve the restore | Named owner approves the exact baseline revision, sanitized source diff, staging-only target, dry-run output, verification procedure and partial-failure recovery. Product-direction approval is **not** this approval. |
| 8 | Apply once, then verify schema only | Only after step 7, authorized engineer applies the reviewed baseline to staging and immediately runs schema verification, lint, definition diff and ledger checks. Stop on any discrepancy; no data restore over a failed schema. |

### Verification gaps in the existing scripts

The prepared verifier checks expected object names/counts, RLS enabled, private buckets, no active cron jobs and zero public rows. It does **not** prove exact function bodies, effective policy authorization, column/constraint/index parity or all grants. Add a normalized definition diff and explicit privilege/allow/deny checks; matching counts can conceal wrong definitions.

Preflight must also verify the **entire** destination application migration ledger is empty, destination identity, no unexpected application objects and the expected managed Auth/Storage environment. The current SQL checks the baseline version, public tables, known buckets and known Auth triggers, so it is not sufficient by itself. Rehearse optional-table/schema cases against an isolated disposable local target before using it as a remote gate.

Restore parity may reproduce known source weaknesses. Keep access locked down and sign-up/external effects disabled until separately reviewed staging security corrections pass. Do not silently patch production or conceal security changes within a purported exact source baseline.

## 2. Steps requiring your action

### A. Confirm GitHub ownership and synchronization

1. In **Lovable → Project settings → Git**, confirm the provider is GitHub, note the linked repository and selected branch, and check its status. **Do not disconnect/reconnect** to prove ownership; reconnecting creates a different repository.
2. Open that repository in GitHub and confirm it is under **PlayersTV**, not a personal account. Confirm company administrators and the migration engineer have the intended access and reviewed-change controls.
3. Confirm the connected branch contains the prepared baseline package and review commit `0628444` (plus this next-actions update after sync). Comparing a commit proves those changes arrived; also check the current sync status.
4. Share the repository URL and a **redacted** status screenshot or owner confirmation. No credentials, private source contents or access tokens are needed.

I cannot see the Git integration status or external repository owner through local remotes: they expose Lovable's transport. Saving a local commit is not proof of completed GitHub sync. Use the currently connected repository as instructed; no new repository is needed.

### B. Provide authorized access through company channels

1. Name the source operator, migration engineer, security reviewer and person who approves the staging restore.
2. Give the engineer least-privilege read access for source inventory and staging-only permissions for FanCircle Staging under PlayersTV. Keep source/live writes off-limits.
3. Put credentials in your company secret manager or the engineer's protected local environment. **Never paste passwords, connection strings, access tokens, service keys, exports or user records into chat.**
4. Have the source operator privately provide the schema/ledger evidence and Auth, storage, configuration and secret-**name** inventory. Sanitize anything attached to a review.
5. Approve the exact restore plan only once the baseline diff, preflight, dry run and verification checks are ready. Later data restore and app connection each need their own approved scope.

### C. Settings decisions before real account testing

Approve staging Auth providers, SMTP/test email recipients, staging site/redirect allowlists, data test scope, venue/notification isolation and access protection. Preserve live Auth UUIDs in any later approved identity restore; do not recreate existing users with new IDs or assume sessions transfer. Decide whether test users alone suffice first, or an encrypted/selective source-data restore is necessary.

## 3. Exact safe tooling sequence — for the authorized engineer

Use the secure credential-entry and tooling commands in [the staging package](staging-package/README.md#2-securely-connect-migration-tooling). They must run in the company-controlled Cursor/local environment, not with secrets pasted here. Pin/review the CLI version and inspect its supported flags. No connection has been performed in this chat.

1. Check project listing and select **FanCircle Staging / PlayersTV / `lzbqhvlrohxjujtnuyle`**. Stop if any identity differs.
2. Link tooling to that staging ref only; list remote migrations and verify there are no application migrations. Linking is preparation, not schema application.
3. Use the staging Connect panel's exact host/user settings and TLS. Run the read-only empty-target preflight with a protected password environment variable, not a password-bearing command argument.
4. Run `supabase db push --remote --dry-run --skip-vault` with the reviewed pinned CLI. Expected plan: **only** the reconciled canonical baseline. Keep the historical ledgers audit-only.
5. Submit sanitized evidence for explicit restore approval. **Stop here until approved.**
6. After approval, the engineer uses the apply command already documented in the package, then `verify-schema-only.sql`, database lint, migration-list verification and normalized definition/privilege checks.

Any initial preflight failure or partial application is a stop condition. Review transactional/managed-object behavior and determine a staging-only recovery procedure first; never use production, blindly rerun the baseline or run `--clean` to suppress conflicts.

## 4. What I can safely implement now

Without live/staging credentials or database writes, I can:

- Maintain this gate/checklist and approved priority roadmap; preserve the current consumer experience and original designs.
- Prepare **offline** source reconciliation, reviewed audit archive, stronger preflight/definition/privilege checks and static regression tests from authorized supplied evidence.
- Design staging-only security corrections and test cases for event approval, caller identity, role scope, upload/media portability and signed-ticket validation, keeping proposed migrations outside active paths until review.
- Prepare typed company-backend contracts and the Feed/Discover/Circles/Profile component reuse plan without flipping the connection flag or pretending preview data is real.
- Refine the social data model and direct restaurant approval test plan as separate workstreams; no social schema is merged into source-parity verification.

**I cannot safely claim or complete now:** live-source parity, GitHub ownership/sync, remote preflight, staging restore, provider/SMTP configuration, persistent account/social activity, genuine RSVP/tickets or deployment. These depend on the evidence, permissions and approvals above. This deliverable updates guidance only; it does not start an app redesign or activate backend writes.

## 5. Verification required before connecting FanCircle

Schema-only restore is necessary but **not enough** to connect fans.

### Gate A — Accepted schema

- Source drift reconciled; expected definitions, constraints, indexes, grants, policies, functions/triggers and migration version match the reviewed plan.
- Schema verifier and database lint pass; no unexpected public rows or active external jobs.
- Baseline/audit evidence in the selected repository and GitHub review/ownership verified.

### Gate B — Security and configuration

- Fix overlapping creator policies so athlete publication actually requires PlayersTV staff approval; test direct database/API attempts, not only the screen.
- Validate caller identity/ownership before every privileged public handler; review RPC execute permissions and `SECURITY DEFINER` behavior.
- Resolve athlete UUID versus Auth UUID semantics and constrain/replace automatic bootstrap-admin assignment before general sign-up.
- Remove the browser-bundled admin-secret trust model; no privileged key in client code.
- Configure company Auth/Google/SMTP, account confirmation/recovery, redirect allowlists and protected staging access. Remove reliance on legacy device-local authentication.
- Verify private storage authorization and portable event/sponsor media, including nested JSON links. Database schema does not copy object bytes.

### Gate C — Approved data and storage scope

- Use real staging fixtures or separately approved selective restore; preserve identity and canonical event IDs where source records are restored.
- Reconcile relevant table/auth counts, FKs, sequence state, object manifests, bytes/checksums and permissions. Do not commit raw user data or exports.
- Isolate email, webhooks, jobs and provider actions so staging cannot notify production fans, publish external content or duplicate source effects.

### Gate D — Signed-in end-to-end acceptance

- Real staging fan signs in, discovers an approved athlete event, RSVPs, reloads and reads the same reservation/ticket; pending intent survives sign-in safely.
- One event ID across Discover, circles and event detail; identical authoritative availability. No copied event rows or demo “going” counts.
- Duplicate RSVP is idempotent; two fans racing the last seat cannot overbook; cancellation promotes exactly one eligible waitlisted fan deterministically.
- Signed QR rejects tampering/wrong-event/cancelled tickets; authorized check-in is replay-safe; attendee data is scoped correctly. QR display alone is not signed validation; Apple Wallet/paid checkout remain unavailable.
- Anonymous, fan, athlete manager, brand and staff allow/deny tests pass. Browser read-back and desktop/phone design preservation are evidenced with no critical runtime errors.

### Gate E — Explicit connection decision

Approve the company staging contract and acceptance evidence, then connect the consumer app to that staging backend and replace its deliberate pending stub. Repeat the signed-in journey through the actual connected FanCircle UI. No public deployment or production cutover is included; each requires separate authorization.

**Immediate next company action:** verify the existing Git connection in Lovable and GitHub, and assign the authorized source/migration operators. **Next engineering action:** reconcile the live schema/ledgers and harden the preflight/verification package before requesting restore approval.