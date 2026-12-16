import { createFileRoute } from "@tanstack/react-router";
import { DealPage } from "@/components/fancircle/Deals";
import { fanCircleHead } from "@/lib/fancircle/metadata";

export const Route = createFileRoute("/deals/$offerId")({
  head: () => fanCircleHead("Deal", "A game-day restaurant deal on FanCircle."),
  component: DealRoute,
});
function DealRoute() { const { offerId } = Route.useParams(); return <DealPage id={offerId} />; }
