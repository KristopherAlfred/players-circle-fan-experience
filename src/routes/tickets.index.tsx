import { createFileRoute } from "@tanstack/react-router";
import { TicketsHome } from "@/components/fancircle/TicketPages";
import { fanCircleHead } from "@/lib/fancircle/metadata";

type Search = { league?: string; q?: string };
export const Route = createFileRoute("/tickets/")({
  validateSearch: (search: Record<string, unknown>): Search => ({
    ...(typeof search["league"] === "string" && search["league"] !== "All" ? { league: search["league"] } : {}),
    ...(typeof search["q"] === "string" && search["q"].trim() ? { q: search["q"].slice(0, 60) } : {}),
  }),
  head: () => fanCircleHead("Game Tickets", "Find upcoming games, choose your seats and go with your circle on FanCircle."),
  component: TicketsRoute,
});

function TicketsRoute() {
  const { league, q } = Route.useSearch(); const navigate = Route.useNavigate();
  const go = (next: Search) => { void navigate({ to: ".", search: next, replace: true, resetScroll: false }); };
  return <TicketsHome league={league ?? "All"} query={q ?? ""}
    onLeague={next => go({ ...(next === "All" ? {} : { league: next }), ...(q ? { q } : {}) })}
    onQuery={text => go({ ...(league ? { league } : {}), ...(text.trim() ? { q: text } : {}) })} />;
}
