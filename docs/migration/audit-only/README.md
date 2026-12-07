# Source audit archive — NEVER APPLY

Original source files from read-only commit `2a7a66bd829b93789bce966253441e6a3870964f` are preserved byte-for-byte under `source/`: four historical Supabase migrations, 22 Drizzle migrations, their journal, and four source baseline files. All 31 match `../staging-package/source-history.sha256`.

This directory is evidence, not a migration runner input. Historical SQL contains superseded permissions, sample/catalog seed statements and a schedule; **never execute it or import its seed data into this consumer app**. Do not place it under active `supabase/migrations` or `drizzle` paths. No user export, environment file, repository metadata, object bytes or secret values were copied. Credential-shaped literal screening was performed; security review still applies to schema definitions and historical seeds.

Verify from this directory's `source/` with `sha256sum -c ../../staging-package/source-history.sha256`. The consolidated candidate remains the only proposed destination migration. These source files are not evidence of which migrations ran live.
