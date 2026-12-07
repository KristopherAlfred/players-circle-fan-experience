# Players Circle fan app — open items

Completed preparation: read-only source inventory, canonical-history assessment, staging/cutover/rollback runbook, company-access checklist, live inventory script, and separate FanCircle architecture.

Open migration tasks:
- Verify live backend inventory, identities, records, buckets, secret names, and schedules with authorized company access
- Resolve source event-approval overlap, public privileged-handler authorization, athlete/auth UUID semantics, browser-bundled admin credential, and signed-media portability before real fan writes
- Obtain the PlayersTV backend GitHub repository/access and move the prepared canonical baseline through its reviewed pull-request process
- Complete the authorized live-source schema diff and resolve every difference before approving staging application
- Dry-run and test the prepared canonical baseline on empty FanCircle Staging (`lzbqhvlrohxjujtnuyle`) only after restore-plan approval; no migration has been linked or applied
- Implement FanCircle only as a later feature-flagged workstream; do not block core launch

Waiting on the company-owned backend migration (Architecture v3 F01/F02, R01, Q01):
- Connect published events + discovery (`/e/:id`) to company staging backend
- Atomic RSVP / waitlist and signed QR tickets via server operations
- Fan sign-in and return-to-event (`/auth`)
- Published athlete fan apps (`/app/:slug`, `/fan-app/:slug`) and bio links
- External content APIs (videos/news/live) need `VITE_DAME_BIO_API_URL` confirmed
- Replace temporary substitute for `curry-landing.png` (transfer from source failed)
- Optional cleanup: remove unused athlete templates (Dame, Sloane, Myron, generic) from shared renderer code once safe
- Visual-regression evidence desktop + mobile vs source
