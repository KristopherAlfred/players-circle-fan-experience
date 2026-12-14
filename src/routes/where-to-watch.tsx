import { createFileRoute } from "@tanstack/react-router";
import { WhereToWatchPage } from "@/components/fancircle/WhereToWatch";
import { readWatchFilter, type WatchFilter } from "@/lib/fancircle/whereToWatch";
import { fanCircleHead } from "@/lib/fancircle/metadata";

type Search = { view?: "map"; filter?: WatchFilter; game?: string };
export const Route = createFileRoute("/where-to-watch")({
  validateSearch: (search: Record<string, unknown>): Search => {
    const out: Search = {};
    if (search["view"] === "map") out.view = "map";
    const filter = readWatchFilter(search["filter"]);
    if (filter !== "For You") out.filter = filter;
    if (typeof search["game"] === "string" && /^[A-Z]{2,5}:\d{1,14}$/.test(search["game"])) out.game = search["game"];
    return out;
  },
  head: () => fanCircleHead("Where to Watch", "Find your game and your people: sports bars, restaurants and watch parties near you on FanCircle."),
  component: WhereToWatchRoute,
});

function WhereToWatchRoute() {
  const { view, filter, game } = Route.useSearch(); const navigate = Route.useNavigate();
  return <WhereToWatchPage view={view} filter={filter ?? "For You"} game={game}
    onView={next => { void navigate({ search: prev => { const { view: _old, ...rest } = prev; return next ? { ...rest, view: next } : rest; }, replace: true }); }}
    onFilter={next => { void navigate({ search: prev => { const { filter: _old, ...rest } = prev; return next === "For You" ? rest : { ...rest, filter: next }; }, replace: true, resetScroll: false }); }}
    onGame={next => { void navigate({ search: prev => { const { game: _old, ...rest } = prev; return next ? { ...rest, game: next } : rest; }, replace: true, resetScroll: false }); }} />;
}
