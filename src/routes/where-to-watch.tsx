import { createFileRoute } from "@tanstack/react-router";
import { WhereToWatchPage } from "@/components/fancircle/WhereToWatch";
import { readWatchFilter, type WatchFilter } from "@/lib/fancircle/whereToWatch";
import { DISTANCE_CHOICES, readPromo, type PromoFilter } from "@/lib/fancircle/offers";
import { fanCircleHead } from "@/lib/fancircle/metadata";

type Search = { view?: "map"; filter?: WatchFilter; game?: string; deals?: PromoFilter; cuisine?: string; miles?: number };
export const Route = createFileRoute("/where-to-watch")({
  validateSearch: (search: Record<string, unknown>): Search => {
    const out: Search = {};
    if (search["view"] === "map") out.view = "map";
    const filter = readWatchFilter(search["filter"]);
    if (filter !== "For You") out.filter = filter;
    if (typeof search["game"] === "string" && /^[A-Z]{2,5}:\d{1,14}$/.test(search["game"])) out.game = search["game"];
    const deals = readPromo(search["deals"]);
    if (deals !== "All") out.deals = deals;
    if (typeof search["cuisine"] === "string" && search["cuisine"].trim() && search["cuisine"].length <= 40) out.cuisine = search["cuisine"].trim();
    const miles = DISTANCE_CHOICES.find(m => m === Number(search["miles"]));
    if (miles) out.miles = miles;
    return out;
  },
  head: () => fanCircleHead("Where to Watch", "Find your game and your people: sports bars, restaurants and watch parties near you on FanCircle."),
  component: WhereToWatchRoute,
});

function WhereToWatchRoute() {
  const { view, filter, game, deals, cuisine, miles } = Route.useSearch(); const navigate = Route.useNavigate();
  return <WhereToWatchPage view={view} filter={filter ?? "For You"} promo={deals} cuisine={cuisine} miles={miles} game={game}
    onView={next => { void navigate({ search: prev => { const { view: _old, ...rest } = prev; return next ? { ...rest, view: next } : rest; }, replace: true }); }}
    onRefine={patch => { void navigate({ search: prev => {
      const next = { ...prev };
      if (patch.filter !== undefined) { if (patch.filter === "For You") delete next.filter; else next.filter = patch.filter; }
      if (patch.promo !== undefined) { if (patch.promo === "All") delete next.deals; else next.deals = patch.promo; }
      if (patch.cuisine !== undefined) { if (patch.cuisine === null) delete next.cuisine; else next.cuisine = patch.cuisine; }
      if (patch.miles !== undefined) { if (patch.miles === null) delete next.miles; else next.miles = patch.miles; }
      return next;
    }, replace: true, resetScroll: false }); }}
    onGame={next => { void navigate({ search: prev => { const { game: _old, ...rest } = prev; return next ? { ...rest, game: next } : rest; }, replace: true, resetScroll: false }); }} />;
}
