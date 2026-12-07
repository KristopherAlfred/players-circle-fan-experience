# Players Circle Fan Experience

https://lovable.dev/projects/a5182a8b-aa46-4023-98b9-bb9010a931b1?messageId=main%3Aagent%2300000000046026%23ast%3A5E42BYYBExtract the existing Players Circle fan app from the referenced project. Preserve its designs, premium event cards, athlete profiles, animations, RSVP and ticket screens. Exclude PlayersOS dashboards and unrelated tools.

This is the fan-facing application; PlayersTV Admin, Athlete Creator and Brand Studio will be separate connected applications. Follow our Players Circle Architecture v3 plan.

Do not create a separate database, duplicate event records, change the original project or publish. First inspect the source and prepare the extraction; connect real data only through our controlled company-owned backend migration. Clearly identify anything awaiting that connection @project:a5182a8b-aa46-4023-98b9-bb9010a931b1:"Homecoming Gathering Guide" follow this

## Company backend migration

The preparation pack is in [`docs/migration/`](docs/migration/README.md). It includes the source inventory, staging/cutover/rollback runbook, company-access checklist, and the separate [FanCircle watch-party architecture](docs/fancircle/watch-party-architecture.md). No backend has been connected or modified.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/cc2e1bea-8e9c-4fac-840f-6823ec6645d7).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
