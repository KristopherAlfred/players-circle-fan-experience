import { createFileRoute } from "@tanstack/react-router";
import { TicketsHome } from "@/components/fancircle/TicketPages";
import { fanCircleHead } from "@/lib/fancircle/metadata";

type Search = { league?: string };
export const Route = createFileRoute("/tickets/")({
  validateSearch: (search: Record<string, unknown>): Search => typeof search["league"] === "string" && search["league"] !== "All" ? { league: search["league"] } : {},
  head: () => fanCircleHead("Game Tickets", "Find upcoming games, choose your seats and go with your circle on FanCircle."),
  component: TicketsRoute,
});

function TicketsRoute() {
  const { league } = Route.useSearch(); const navigate = Route.useNavigate();
  return <TicketsHome league={league ?? "All"} onLeague={next => { void navigate({ search: next === "All" ? {} : { league: next }, replace: true, resetScroll: false }); }} />;
}
