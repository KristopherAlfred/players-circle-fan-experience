import { createFileRoute } from "@tanstack/react-router";
import { QuickBookPage } from "@/components/fancircle/QuickBook";
import { fanCircleHead } from "@/lib/fancircle/metadata";
import { readBookMode } from "@/lib/fancircle/quickBook";

type Search = { mode?: "table"; place?: string; game?: string };
export const Route = createFileRoute("/watch-parties/new")({
  validateSearch: (search: Record<string, unknown>): Search => {
    const out: Search = {};
    if (readBookMode(search["mode"]) === "table") out.mode = "table";
    const place = search["place"];
    if (typeof place === "string" && place.trim()) out.place = place.trim().slice(0, 80);
    if (typeof search["game"] === "string" && /^[A-Z]{2,5}:\d{1,14}$/.test(search["game"])) out.game = search["game"];
    return out;
  },
  head: () => fanCircleHead("Book it", "Host a watch party or book a table in a few taps. Design preview."),
  component: QuickBookRoute,
});
function QuickBookRoute() {
  const { mode, place, game } = Route.useSearch();
  const navigate = Route.useNavigate();
  return <QuickBookPage mode={mode ?? "party"} place={place} game={game} onMode={next => { void navigate({ to: ".", search: prev => { const { mode: _old, ...rest } = prev; return next === "table" ? { ...rest, mode: "table" as const } : rest; }, replace: true, resetScroll: false }); }} />;
}
