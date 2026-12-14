import { createFileRoute } from "@tanstack/react-router";
import { TicketConfirmation } from "@/components/fancircle/TicketPages";
import { fanCircleHead } from "@/lib/fancircle/metadata";
import { readTicketSearch } from "@/lib/fancircle/tickets";

export const Route = createFileRoute("/tickets/$league/$id/confirmation")({
  validateSearch: readTicketSearch,
  head: () => fanCircleHead("Confirmation", "Your ticket order summary for this game."),
  component: TicketStepRoute,
});

function TicketStepRoute() {
  const { league, id } = Route.useParams(); const search = Route.useSearch(); const navigate = Route.useNavigate();
  return <TicketConfirmation league={league} id={id} search={search} onChange={next => { void navigate({ search: next, replace: true, resetScroll: false }); }} />;
}
