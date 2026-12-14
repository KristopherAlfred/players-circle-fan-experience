import { createFileRoute } from "@tanstack/react-router";
import { SelectTickets } from "@/components/fancircle/TicketPages";
import { fanCircleHead } from "@/lib/fancircle/metadata";
import { readTicketSearch } from "@/lib/fancircle/tickets";

export const Route = createFileRoute("/tickets/$league/$id/")({
  validateSearch: readTicketSearch,
  head: () => fanCircleHead("Select Tickets", "Choose a ticket level and how many seats you need for this game."),
  component: TicketStepRoute,
});

function TicketStepRoute() {
  const { league, id } = Route.useParams(); const search = Route.useSearch(); const navigate = Route.useNavigate();
  return <SelectTickets league={league} id={id} search={search} onChange={next => { void navigate({ search: next, replace: true, resetScroll: false }); }} />;
}
