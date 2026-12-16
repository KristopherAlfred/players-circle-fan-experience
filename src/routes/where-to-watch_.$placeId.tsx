import { createFileRoute } from "@tanstack/react-router";
import { VenueProfilePage } from "@/components/fancircle/WhereToWatch";
import { readVenueTab, type VenueTab } from "@/lib/fancircle/whereToWatch";
import { fanCircleHead } from "@/lib/fancircle/metadata";

type Search = { game?: string; tab?: VenueTab };
export const Route = createFileRoute("/where-to-watch_/$placeId")({
  validateSearch: (search: Record<string, unknown>): Search => {
    const out: Search = {};
    if (typeof search["game"] === "string" && /^[A-Z]{2,5}:\d{1,14}$/.test(search["game"])) out.game = search["game"];
    const tab = readVenueTab(search["tab"]);
    if (tab !== "overview") out.tab = tab;
    return out;
  },
  head: () => fanCircleHead("Venue", "Venue details, watch parties and game-day plans on FanCircle."),
  component: VenueRoute,
});
function VenueRoute() {
  const { placeId } = Route.useParams(); const { game, tab } = Route.useSearch(); const navigate = Route.useNavigate();
  return <VenueProfilePage id={placeId} game={game} tab={tab ?? "overview"} onTab={next => { void navigate({ search: prev => { const { tab: _old, ...rest } = prev; return next === "overview" ? rest : { ...rest, tab: next }; }, replace: true, resetScroll: false }); }} />;
}
