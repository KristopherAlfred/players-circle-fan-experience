# Players Circle fan app — open items

Waiting on the company-owned backend migration (Architecture v3 F01/F02, R01, Q01):
- Connect published events + discovery (`/e/:id`) to company staging backend
- Atomic RSVP / waitlist and signed QR tickets via server operations
- Fan sign-in and return-to-event (`/auth`)
- Published athlete fan apps (`/app/:slug`, `/fan-app/:slug`) and bio links
- External content APIs (videos/news/live) need `VITE_DAME_BIO_API_URL` confirmed
- Replace temporary substitute for `curry-landing.png` (transfer from source failed)
- Optional cleanup: remove unused athlete templates (Dame, Sloane, Myron, generic) from shared renderer code once safe
- Visual-regression evidence desktop + mobile vs source
