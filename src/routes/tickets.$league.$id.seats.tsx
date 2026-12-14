import { createFileRoute } from "@tanstack/react-router";
import { SeatSelection } from "@/components/fancircle/TicketPages";
import { fanCircleHead } from "@/lib/fancircle/metadata";
import { readTicketSearch } from "@/lib/fancircle/tickets";

export const Route = createFileRoute("/tickets/$league/$id/seats")({
  validateSearch: readTicketSearch,
  head: () => fanCircleHead("Select Your Seats", "Pick your section on the seating map for this game."),
  component: TicketStepRoute,
});

function TicketStepRoute() {
  const { league, id } = Route.useParams(); const search = Route.useSearch(); const navigate = Route.useNavigate();
  return <SeatSelection league={league} id={id} search={search} onChange={next => { void navigate({ search: next, replace: true, resetScroll: false }); }} />;
}
