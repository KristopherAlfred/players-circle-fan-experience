# Players Circle migration preparation

Prepared without production access or changes to the original project.

- [Latest staging preparation results](staging-preparation-results.md) — archived originals, offline source comparison, corrected restore defect, tested read-only checks, exact Cursor/Supabase procedure and remaining remote-access blockers.

- [Source backend inventory](source-backend-inventory.md) — checked-in schema, migration histories, permissions, functions, integrations, and live-verification gaps.
- [Read-only live inventory script](live-inventory.sql) — authorized aggregate/metadata verification without user rows, object paths, secret values, function bodies, or job commands.
- [Migration runbook](migration-runbook.md) — staging restore, auth/storage/functions, fan connection, synchronization tests, production cutover, and rollback.
- [Company-access checklist](company-access-checklist.md) — exact owner tasks across Supabase, GitHub, Lovable, Cursor, and Vercel.
- [FanCircle Staging schema restore package](staging-package/README.md) — canonical schema-only candidate, historical manifest/checksums, empty-target preflight, post-restore verifier, secure CLI connection steps, and configuration inventory. Prepared for staging ref `lzbqhvlrohxjujtnuyle`; not linked or applied.
- [FanCircle leadership readiness review](../fancircle/leadership-readiness-review.md) — ten-part assessment of real versus demo features, preserved components, proposed consumer navigation, additive tables, staged release, tests and leadership decisions; no implementation authorized.
- [FanCircle watch-party architecture](../fancircle/watch-party-architecture.md) — feature-flagged restaurant design within the broader FanCircle consumer platform; separate from the source-parity migration.

The first safe implementation is the read-only source inventory and canonical migration-history reconciliation. No database has been created, no existing backend has been removed or replaced, no live users or records have been modified, and no app has been published.
