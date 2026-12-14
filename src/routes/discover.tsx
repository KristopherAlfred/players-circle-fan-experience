import { createFileRoute } from "@tanstack/react-router";
import { DiscoverPage, type DiscoverView } from "@/components/fancircle/DiscoverPages";
import { readCategory, type DiscoverCategory } from "@/lib/fancircle/discoverHome";
import { fanCircleHead } from "@/lib/fancircle/metadata";

type Search = { view?: DiscoverView; cat?: DiscoverCategory };
export const Route = createFileRoute("/discover")({
  validateSearch: (search: Record<string, unknown>): Search => {
    const out: Search = {};
    if (search["view"] === "map" || search["view"] === "calendar") out.view = search["view"];
    const cat = readCategory(search["cat"]);
    if (cat !== "All") out.cat = cat;
    return out;
  },
  head: () => fanCircleHead("Discover", "Watch parties, restaurants, fan circles, events and game tickets for your city and your teams."),
  component: DiscoverRoute,
});

function DiscoverRoute() {
  const { view, cat } = Route.useSearch(); const navigate = Route.useNavigate();
  return <DiscoverPage view={view} category={cat ?? "All"}
    onView={next => { void navigate({ search: prev => { const { view: _old, ...rest } = prev; return next ? { ...rest, view: next } : rest; }, replace: true }); }}
    onCategory={next => { void navigate({ search: prev => { const { cat: _old, ...rest } = prev; return next === "All" ? rest : { ...rest, cat: next }; }, replace: true, resetScroll: false }); }} />;
}
