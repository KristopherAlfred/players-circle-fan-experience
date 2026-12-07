# FanCircle Staging schema restore package

Status: **prepared, not linked, not applied**. Destination: **FanCircle Staging**, PlayersTV organization, project ref **`lzbqhvlrohxjujtnuyle`**.

This package reconstructs the source structure only. It contains no application records, auth users, downloaded objects, credentials, seed rows, or active schedules. The original backend and production remain untouched.

## What was verified

- Read-only source commit: `2a7a66bd829b93789bce966253441e6a3870964f`.
- Historical ledger: four Supabase migrations and 22 journal-ordered Drizzle migrations. Their exact filenames and SHA-256 hashes are in `manifest.json` and `source-history.sha256`.
- Candidate canonical result: 38 public tables, RLS enabled on all 38, 22 public functions, 18 public triggers, 94 public policies, 112 table-grant statements, two auth triggers, two private buckets, and six application storage policies.
- The December 2 public baseline has no application `INSERT` or `COPY` statements.
- Static package tests cover those counts, private buckets, lack of application data, CLI cleanup, and disabled scheduling.
- Original source SQL/journal/baseline files are now preserved byte-for-byte under `../audit-only/source/`; all 31 checksums pass. They are audit-only, never a runner input.
- See [current preparation results and exact operator procedure](../staging-preparation-results.md) for strengthened checks, the corrected schema-lookup portability defect, local test limitations and remaining remote gates. This supersedes older checklist statuses.

This is still **source-code verification, not live-schema verification**. An authorized source operator must complete the live diff before approval. The source migration filenames do not prove which migrations ran on the live backend.

## Canonicalization decisions

`20261207000000_fancircle_source_schema_baseline.sql` combines the December 2 public schema, auth triggers, private buckets, and storage policies in the source-documented order. It also:

1. Removes pg_dump's `\restrict`/`\unrestrict` psql meta-commands for Supabase CLI compatibility.
2. Changes `CREATE SCHEMA public` to `CREATE SCHEMA IF NOT EXISTS public`, because managed Supabase already initializes that schema.
3. Adds `pg_cron` and its postgres grants, required by historical migration `0021` but absent from the public dump.
4. Does **not** schedule the Brandfetch cleanup job. Enable it only after live verification and an isolated staging test window.
5. Excludes historical connector/bootstrap/cache seed rows. Real configuration/data must come only from the reviewed source export.
6. Restores `search_path = public, pg_catalog` before appending the separate source Auth/storage scripts; otherwise the dump's empty lookup makes unqualified storage references fail. Original definitions remain unchanged.

Never replay the four Supabase and 22 Drizzle files over this consolidated baseline. Keep them as audit evidence in the company backend repository.

## Package contents

- `20261207000000_fancircle_source_schema_baseline.sql` — canonical schema-only candidate; deliberately outside active `supabase/migrations/` in this fan app.
- `manifest.json` — source revision, destination ref, exact historical hashes, transformations, and release gates.
- `source-history.sha256` — immutable source-history and baseline checksums.
- `preflight.sql` — read-only empty-target guard.
- `verify-schema-only.sql` — read-only structural assertions; run before any data restore.
- `staging-configuration.md` — auth, storage, functions, schedules, application variables, and security gaps.
- `catalog-fingerprint.sql`, `reference-catalog.json` — names/hashes-only definition comparison; reference generated from a local source reconstruction, not live data or managed-service verification.
- `candidate.sha256`, `offline-comparison.json` — candidate integrity and exact offline comparison/test limitations.

## 1. Commit the baseline to the company backend repository

PlayersTV verified ownership/synchronization and instructed us to use the currently connected repository (December 7, 2026). This package is tracked there outside active migration paths. No replacement repository or reconnection is needed. Migration review, source verification, staging permissions and restore approval remain separate gates.

In Cursor, an authorized migration engineer should open or clone that same verified connected GitHub repository and prepare its reviewed migration branch. The commands below are for that authorized company environment only, not commands run by this preparation:

```bash
git clone <PLAYERS_TV_BACKEND_REPOSITORY_SSH_URL>
cd <PLAYERS_TV_BACKEND_REPOSITORY>
git switch -c migration/fancircle-staging-baseline
mkdir -p supabase/migrations migration-evidence
```

After live reconciliation and restore-plan review, copy this package into `migration-evidence/fancircle-staging/`, then copy **only** the approved canonical SQL into `supabase/migrations/20261207000000_fancircle_source_schema_baseline.sql` in the company checkout. Keep original paths nested under `docs/migration/audit-only/source/`, never at active repository-root migration paths. Do not replay the histories or their seed/schedule statements.

```bash
git status --short
git diff --check
git add supabase/migrations migration-evidence
git commit -m "Prepare FanCircle staging schema baseline"
```

Open a pull request containing the canonical SQL, manifest, preflight/verification SQL, live-source sanitized diff, and security review. Require review and branch protection. Committing the migration does not apply it.

## 2. Securely connect migration tooling

Use a company-managed migration machine or Cursor environment with Docker and PostgreSQL 17 client tools. Pin the Supabase CLI in the backend repository so every operator uses the same version:

```bash
npm install --save-dev supabase
npx supabase --version
pg_restore --version
psql --version
```

Create a staging-scoped Supabase access token with the minimum available permissions. The installed CLI identifies `project_admin_read` for linking, plus `projects_read`, `database_pooling_config_read`, and `database_write` for remote migration operations. Where the dashboard supports project restriction, restrict it to FanCircle Staging only; never grant production access. Do not paste the token or database password into chat, files, tickets, or command arguments. Read them into the protected local shell:

```bash
export STAGING_PROJECT_REF='lzbqhvlrohxjujtnuyle'
read -rsp 'Supabase access token: ' SUPABASE_ACCESS_TOKEN; printf '\n'; export SUPABASE_ACCESS_TOKEN
read -rsp 'FanCircle Staging database password: ' SUPABASE_DB_PASSWORD; printf '\n'; export SUPABASE_DB_PASSWORD
```

From the company backend repository root:

```bash
npx supabase projects list
npx supabase link --project-ref "$STAGING_PROJECT_REF"
npx supabase migration list --remote
```

Before continuing, confirm the project list shows **FanCircle Staging** under **PlayersTV** with ref `lzbqhvlrohxjujtnuyle`. Confirm the linked remote has no application migrations. If the name, organization, or ref differs, stop and unlink locally; never try the source or production ref.

Official CLI references: [link](https://supabase.com/docs/reference/cli/supabase-link), [migration list](https://supabase.com/docs/reference/cli/supabase-migration-list), and [db push](https://supabase.com/docs/reference/cli/supabase-db-push).

## 3. Run the read-only target preflight

Use the **direct** connection settings from FanCircle Staging → Connect. Keep the password in `PGPASSWORD`, not in a URI typed into shell history or a process argument:

```bash
export PGHOST="db.${STAGING_PROJECT_REF}.supabase.co"
export PGPORT='5432'
export PGUSER='postgres'
export PGDATABASE='postgres'
export PGSSLMODE='require'
export PGPASSWORD="$SUPABASE_DB_PASSWORD"
psql -v ON_ERROR_STOP=1 -f migration-evidence/fancircle-staging/preflight.sql
```

The expected result is `PREFLIGHT PASSED: empty application target`. Any existing public table, application bucket, auth trigger, or recorded baseline version is a stop condition. If direct networking is unavailable, use the exact staging pooler host and pooler username shown in Supabase Connect; do not guess a region or use production credentials.

## 4. Review the dry run — still no changes

```bash
npx supabase db push --remote --dry-run --skip-vault
```

Review that the dry run contains only `20261207000000_fancircle_source_schema_baseline.sql` and targets the linked staging project. Attach the sanitized command output, source live-schema diff, restore plan, verification results, and rollback owner to the pull request.

**Do not run the apply command until PlayersTV approves that evidence.** The source live inventory and security blockers remain open.

## 5. Apply only after explicit staging approval

The following is the only schema-apply command in this stage. It is intentionally held, not executed:

```bash
npx supabase db push --remote --skip-vault
```

Immediately verify before restoring any records:

```bash
psql -v ON_ERROR_STOP=1 -f migration-evidence/fancircle-staging/verify-schema-only.sql
npx supabase db lint --remote --schema public --fail-on error
npx supabase migration list --remote
```

Expected verifier result: `SCHEMA-ONLY VERIFICATION PASSED`, with 38 public tables, 22 public functions, and 94 public policies. The verifier also checks RLS, functions, triggers, private buckets, storage policies, `pg_cron`, no active cron jobs, and zero application rows. Any failure stops the restore; do not layer a data export over a failed or partial schema.

For schema parity, an authorized engineer should also compare normalized `pg_dump --schema-only` output from source and staging, plus the auth/storage metadata in `live-inventory.sql`. Do not commit dumps containing sensitive definitions or data without security review.

## 6. Later data/storage restore remains a separate gate

After schema acceptance, follow `../migration-runbook.md` for the protected Lovable export, reviewed `pg_restore --list` selective data list, identity-preserving `--data-only` restore, sequence checks, storage object transfer, and aggregate reconciliation. Never use `--clean`, never recreate users with new UUIDs, and never put exports or records in GitHub.

Keep all schedules, webhooks, emails, and external side effects disabled until isolated staging tests are approved. The fan app remains disconnected and unpublished.

## 7. Close the protected shell

```bash
unset SUPABASE_ACCESS_TOKEN SUPABASE_DB_PASSWORD PGPASSWORD
unset PGHOST PGPORT PGUSER PGDATABASE PGSSLMODE STAGING_PROJECT_REF
```

Delete local exports, dumps, logs, or object manifests only through the company's approved secure-retention process; retain required encrypted evidence outside GitHub.
