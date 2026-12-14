import { createFileRoute } from "@tanstack/react-router";
import { SeatView } from "@/components/fancircle/TicketPages";
import { fanCircleHead } from "@/lib/fancircle/metadata";
import { readTicketSearch } from "@/lib/fancircle/tickets";

export const Route = createFileRoute("/tickets/$league/$id/view")({
  validateSearch: readTicketSearch,
  head: () => fanCircleHead("View From Seat", "See the stadium before you choose your seats."),
  component: TicketStepRoute,
});

function TicketStepRoute() {
  const { league, id } = Route.useParams(); const search = Route.useSearch(); const navigate = Route.useNavigate();
  return <SeatView league={league} id={id} search={search} onChange={next => { void navigate({ search: next, replace: true, resetScroll: false }); }} />;
}
