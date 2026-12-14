import { createFileRoute } from "@tanstack/react-router";
import { VenueProfilePage } from "@/components/fancircle/WhereToWatch";
import { fanCircleHead } from "@/lib/fancircle/metadata";

type Search = { game?: string };
export const Route = createFileRoute("/where-to-watch_/$placeId")({
  validateSearch: (search: Record<string, unknown>): Search => {
    const out: Search = {};
    if (typeof search["game"] === "string" && /^[A-Z]{2,5}:\d{1,14}$/.test(search["game"])) out.game = search["game"];
    return out;
  },
  head: () => fanCircleHead("Venue", "Venue details, watch parties and game-day plans on FanCircle."),
  component: VenueRoute,
});
function VenueRoute() { const { placeId } = Route.useParams(); const { game } = Route.useSearch(); return <VenueProfilePage id={placeId} game={game} />; }
