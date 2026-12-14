import { createFileRoute } from "@tanstack/react-router";
import { TicketCheckout } from "@/components/fancircle/TicketPages";
import { fanCircleHead } from "@/lib/fancircle/metadata";
import { readTicketSearch } from "@/lib/fancircle/tickets";

export const Route = createFileRoute("/tickets/$league/$id/checkout")({
  validateSearch: readTicketSearch,
  head: () => fanCircleHead("Checkout", "Review your seats and order before buying tickets."),
  component: TicketStepRoute,
});

function TicketStepRoute() {
  const { league, id } = Route.useParams(); const search = Route.useSearch(); const navigate = Route.useNavigate();
  return <TicketCheckout league={league} id={id} search={search} onChange={next => { void navigate({ search: next, replace: true, resetScroll: false }); }} />;
}
