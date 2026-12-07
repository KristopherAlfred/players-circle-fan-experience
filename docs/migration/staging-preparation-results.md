# FanCircle Staging — preparation results and restore procedure

**December 7, 2026. Prepared for review, not approved to apply.** Destination: **FanCircle Staging**, **PlayersTV**, **`lzbqhvlrohxjujtnuyle`**. GitHub ownership and synchronization are complete by company-owner confirmation; use the currently connected repository.

## What was completed automatically

1. **Access check:** no managed database connection variables, source/staging database credentials or database-query tools are available in this session. Available workspace connectors do not supply database access. The GitHub API connection is separate from Git sync and does not grant database access. Browser/editor session credentials were not repurposed as database or management credentials.
2. **Original evidence preserved:** 31 source files copied byte-for-byte into `docs/migration/audit-only/source/`: four historical Supabase migrations, 22 Drizzle migrations, their journal and four baseline files. All 31 SHA-256 checks pass. No original source file, live record, user, production setting or remote database was changed. Historical seeds/schedules remain inert audit text, not records imported into this app.
3. **Source-file comparison:** all **521 parsed public-baseline statements** remain identical after the documented `CREATE SCHEMA IF NOT EXISTS` normalization. Table, function, trigger, policy, index and constraint definitions were preserved. The candidate adds the source Auth triggers/storage policies, private bucket configuration, unscheduled cron capability and the portability correction below. This is a comparison to source commit `2a7a66bd829b93789bce966253441e6a3870964f`, **not current live-source parity**.
4. **Real restore blocker found and corrected:** the public dump clears `search_path`. Appending the original storage policies then failed with `type "app_role" does not exist`. The candidate now restores `public, pg_catalog` lookup before the appended source scripts. The failure was reproduced without the correction; the corrected local restoration and definition comparison pass. Original archived SQL remains unchanged.
5. **Preflight strengthened:** rejects any destination Supabase/Drizzle history, missing managed Auth/Storage tables/roles, residual public relations/functions/enums/domains, existing users/buckets/objects and active schedules. Fresh projects with absent/empty migration ledgers are handled safely. Read-only transaction, statement/lock timeouts and explicit stop conditions are retained. Project name/organization/ref must still be verified separately; SQL cannot prove company ownership.
6. **Inventory corrected:** removed forbidden temporary-table creation inside a read-only transaction. Counts now emit notices; optional cron and migration ledgers are queried only when present. No record contents, passwords, function bodies, object paths or job commands are emitted.
7. **Verifier strengthened:** checks invalid indexes, unvalidated constraints, disabled triggers, unexpected Auth/storage rows, schema usage and each required service-role table privilege. Added a names-and-hashes catalog covering columns, constraints, indexes, function definitions/settings/permissions, policies, triggers, enums, grants and default privileges. The comparator reports missing/unexpected/changed object keys without printing bodies.
8. **Tests executed:** **13 disposable PostgreSQL 17.12 tests + 9 existing project tests passed**. These include empty-target success, nonbaseline migration rejection, residual-object rejection, original restore-failure reproduction, revoked-grant rejection, read-only capture enforcement, optional-ledger inventory and detection of deliberate column/function/trigger/policy/index/constraint/grant drift. Source-reference and candidate fingerprints match locally.

### Local catalog evidence

| Category | Local source-reference result |
| --- | ---: |
| Public tables / columns / constraints | 38 / 376 / 105 |
| Public indexes, including constraint-backed indexes | 58 (9 explicitly created indexes plus 49 constraint-backed indexes) |
| Public functions / public triggers / application Auth triggers | 22 / 18 / 2 |
| Public policies / application storage policies | 94 / 6 |
| Canonical public definition differences | 0 after documented schema-creation normalization |
| Live-source differences | **Unknown — not queried** |
| Live applied migration history | **Unknown — filenames/journal are not proof of application** |

The local rehearsal used minimal Auth/Storage dependency fixtures, **not actual Supabase services**. Local PostgreSQL did not include `pg_cron`: the full verifier correctly rejected its absence; the remaining checks were tested with that one requirement omitted only in the test harness. **No successful FanCircle Staging restore or full managed-service verification is claimed.** The candidate and actual staging verifier retain the cron requirement unchanged.

Candidate SHA-256: **`ece8f755676865fe56a7780997ccc3b8d82cfe2c58c755c820ec9db8330efb35`**. See `candidate.sha256` and `offline-comparison.json`. Any approved live-drift correction changes the candidate and requires fresh checksum/reference/testing/review.

## What you or the migration engineer must do in Cursor / Supabase

### 1. Source read-only capture — before restore approval

In a separate company-controlled source terminal, an authorized source operator must:

- Obtain source read/catalog access through the existing project owner; do not enable a new backend here or remove the original one.
- Use the source project's approved connection settings and a protected local password/secret manager. No password-bearing URI in commands, Git, chat or screenshots.
- Run `docs/migration/live-inventory.sql` in an approved low-impact window. Capture the notices as well as result sets; it uses a read-only transaction and aborts rather than silently skipping permission errors.
- Capture the public/application Auth/storage fingerprints with the helper below. Keep outputs private until reviewed. The helper validates the confirmed ref against the direct host or project-qualified pooler user, uses TLS and a read-only transaction, and exports only names/hashes. It refuses overwriting an existing output.

```bash
python3 -m pip install -r docs/migration/tools/requirements.txt
# Configure PGHOST, PGPORT, PGUSER, PGDATABASE, PGSSLMODE and PGPASSWORD
# from the SOURCE Connect panel in a protected shell; do not paste secrets here.
python3 docs/migration/tools/capture-catalog.py \
  --target source --confirm-project-ref <SOURCE_PROJECT_REF> \
  --output /secure/company-evidence/source-catalog.json
python3 docs/migration/tools/compare-catalogs.py \
  docs/migration/staging-package/reference-catalog.json \
  /secure/company-evidence/source-catalog.json
```

The reference is a local reconstruction of the checked-in baseline, not a live export. Use the same PostgreSQL major version and `public, pg_catalog` lookup; resolve legitimate environment differences instead of assuming every hash difference is drift. The inventory captures source Supabase version rows and Drizzle IDs/hashes/timestamps when the ledgers exist. Compare these to the audit manifest/journal; do not invent applied history or mark migrations applied.

**Review every missing/unexpected/changed object** involving tables, columns, defaults, types, indexes, constraints, function definitions/configuration/execute grants, triggers, RLS expressions/roles, table/default grants and migration histories. Hash comparison detects definition differences; it does not replace allow/deny security tests or reveal which private configuration values are correct. Any mismatch stops approval until explained. Sanitized comparison results can be supplied here for further preparation; raw users, secrets and full exports cannot.

### 2. Staging preflight — still read-only, no apply

In **FanCircle Staging → Connect**, confirm **PlayersTV / FanCircle Staging / `lzbqhvlrohxjujtnuyle`**, PostgreSQL version, exact direct/pooler settings, and access protection. In a **different staging-only terminal**:

```bash
export STAGING_PROJECT_REF='lzbqhvlrohxjujtnuyle'
read -rsp 'Staging database password: ' PGPASSWORD; printf '\n'; export PGPASSWORD
# Set PGHOST, PGPORT, PGUSER and PGDATABASE from THIS staging Connect panel.
export PGSSLMODE='require'
psql -X -v ON_ERROR_STOP=1 -f docs/migration/staging-package/preflight.sql
psql -X -v ON_ERROR_STOP=1 -c \
  "SELECT name, default_version, installed_version FROM pg_available_extensions WHERE name = 'pg_cron';"
```

Expected: `PREFLIGHT PASSED: empty application target`, and cron available for the candidate's installation. Confirm managed `auth.uid`, `auth.jwt` and `storage.foldername` dependencies and source-required roles/settings. Any existing application history/object/user/bucket or unavailable dependency requires review; do not clean/reset staging blindly. No schema verifier should be called a successful restore before a restore exists.

### 3. Prepare the exact destination stream and dry run

Open the **existing verified connected repository** in Cursor. Keep the audit archive under `docs/migration/audit-only`; never copy its nested historical migration paths into an active root directory. In the authorized company checkout only:

1. Pin and record the Supabase CLI version and PostgreSQL 17 client version. Run the local tests with complete PostgreSQL binaries and `tools/requirements.txt`; optional Nix command: `nix shell nixpkgs#postgresql_17 -c python3 docs/migration/tests/test_sql_checks.py`.
2. If no local Supabase config exists, initialize tooling locally. Do not copy a source project's linked-ref file or environment config. Inspect any CI workflow: committing preparation must not trigger a remote database apply.
3. After live reconciliation and review of the restore plan, copy **only the canonical candidate** to `supabase/migrations/20261207000000_fancircle_source_schema_baseline.sql` in that company checkout. Ensure that active directory has no other pending migrations or historical seeds. Keep this Lovable preparation package outside active paths until that gate.
4. Read a staging-scoped management token into the protected shell, not a command argument or file in Git, then:

```bash
read -rsp 'Staging-scoped access token: ' SUPABASE_ACCESS_TOKEN; printf '\n'; export SUPABASE_ACCESS_TOKEN
npx supabase projects list
npx supabase link --project-ref "$STAGING_PROJECT_REF"
npx supabase migration list --remote
npx supabase db push --remote --dry-run --skip-vault
```

Check the CLI version supports these flags. Expected: correct staging identity, empty remote application ledger and **one canonical pending migration only**. Link/dry-run is not approval to apply; neither was performed here. Keep source and staging credential environments separate, and prevent source/staging job, email, webhook or provider side effects.

### 4. Restore-review gate — stop until approved

Submit a reviewed change containing original evidence/checksums, live-source comparison and history reconciliation, final candidate hash, empty-target preflight, CLI dry-run, exact apply/verification sequence, named operator/reviewer and staging-only partial-failure recovery. No raw records or secrets in GitHub.

Known source security concerns remain tracked: creator-policy overlap versus staff-only publication, unauthorized privileged handlers, athlete/Auth UUID semantics, email-specific bootstrap-admin assignment, public function execute surface, browser-bundled admin credential and persisted source-signed media. Preserve parity visibly, keep fan access/sign-up disabled, and handle security changes in a separately reviewed stage before real writes; do not conceal them in an “unchanged” baseline.

**Product/GitHub approval does not approve a migration.** This restoration procedure is ready for review, not an already approved restore or a claim of managed staging success.

### 5. Apply and acceptance — only after explicit restore approval

The following commands are documented for the approved company operator only; **not executed here**:

```bash
# Confirm linked ref and approved canonical hash immediately before applying.
(cd docs/migration/staging-package && sha256sum -c candidate.sha256)
cmp docs/migration/staging-package/20261207000000_fancircle_source_schema_baseline.sql \
  supabase/migrations/20261207000000_fancircle_source_schema_baseline.sql
npx supabase db push --remote --skip-vault
psql -X -v ON_ERROR_STOP=1 -f docs/migration/staging-package/verify-schema-only.sql
npx supabase db lint --remote --schema public --fail-on error
npx supabase migration list --remote
python3 docs/migration/tools/capture-catalog.py \
  --target staging --confirm-project-ref "$STAGING_PROJECT_REF" \
  --output /secure/company-evidence/staging-catalog.json
python3 docs/migration/tools/compare-catalogs.py \
  docs/migration/staging-package/reference-catalog.json \
  /secure/company-evidence/staging-catalog.json
```

The checksum runs from its package directory; `cmp` must also confirm the active copied SQL is identical. Stop on any error. If the reconciled baseline changed, regenerate the approved checksum/reference first.

Acceptance requires schema verifier/lint success, actual `pg_cron` readiness with **no active jobs**, exact approved definition/permission parity, correct ledger version, zero application/Auth/object rows and the two private application buckets. Any failure stops further work. Assess partial effects and recovery in staging only; never use `--clean`, a production reset or a blind migration rerun. Data/identity/storage restore, security correction, app connection and production deployment are separate later gates.

### 6. End the protected session

Unset staging/source passwords, tokens and connection environment values when finished; retain private evidence only under company-approved encrypted retention. Do not send credentials to this chat.

## What remains blocked, specifically

- **Live-source inventory/comparison and applied-history verification:** requires authorized company source access or sanitized operator results.
- **Remote staging preflight, dependency checks, link/dry-run and managed schema verification:** requires company staging access in Cursor/Supabase; not supplied here.
- **Actual schema restoration:** requires the above evidence and explicit approval of the final revision/procedure. No staging changes were applied.
- **Consumer connection and real accounts/RSVP/tickets:** requires accepted schema plus approved data/storage scope, Auth/configuration, security corrections and signed-in end-to-end checks; a local fixture restore is not enough.

**Your next action:** have the authorized migration engineer run sections 1–3 in the company-controlled environment and return sanitized comparison/preflight/dry-run results. I can reconcile those results and refine the candidate/checks without touching the original backend or applying staging changes.