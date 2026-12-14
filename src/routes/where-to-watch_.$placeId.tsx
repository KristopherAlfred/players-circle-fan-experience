import { createFileRoute } from "@tanstack/react-router";
import { VenueProfilePage } from "@/components/fancircle/WhereToWatch";
import { fanCircleHead } from "@/lib/fancircle/metadata";

export const Route = createFileRoute("/where-to-watch_/$placeId")({
  head: () => fanCircleHead("Venue", "Venue details, watch parties and game-day plans on FanCircle."),
  component: VenueRoute,
});
function VenueRoute() { const { placeId } = Route.useParams(); return <VenueProfilePage id={placeId} />; }
