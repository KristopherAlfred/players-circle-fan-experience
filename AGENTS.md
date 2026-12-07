<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Players Circle fan app (extracted from "Homecoming Gathering Guide")
- This app is the fan-facing frontend only; PlayersOS dashboards, Admin, Athlete Creator and Brand Studio live in separate apps. Why: Architecture v3 four-app split.
- Never create a database, Lovable Cloud project or copied records here; data comes only from the company-owned backend via the controlled migration. Why: single source of truth across all four apps.
- `src/integrations/supabase/client.ts` is a deliberate disconnected stub returning BACKEND_PENDING; replace it only when the company backend contract is connected, and flip `BACKEND_CONNECTED` in `src/lib/backend/connection.ts`. Why: makes every unconnected path visibly pending instead of faking data.
- Preserved source components (experience, circleEvents, templates) must not be redesigned; tsconfig keeps the source's looser strictness flags so they compile unchanged. Why: design preservation requirement (§11).
- Only the Players Circle (PlayersTV `playerstv` template) fan app is exposed; other athlete templates (Dame, Sloane, Myron, generic) must not be routed or shown. Why: user scope decision.
- The production target is PlayersTV-owned external Supabase, with GitHub holding source and migration history and Vercel hosting the applications; use Cursor for backend migration and security work. Why: company architecture requires externally managed infrastructure without changing the fan frontend.
