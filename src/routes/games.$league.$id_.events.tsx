import { createFileRoute } from "@tanstack/react-router";
import { GameDayGuide } from "@/components/fancircle/GameDayGuide";
import { fanCircleHead } from "@/lib/fancircle/metadata";

export const Route = createFileRoute("/games/$league/$id_/events")({
  head: () => fanCircleHead("Game Day Guide", "Watch parties, tailgates, specials and fan events around this game."),
  component: GameDayRoute,
});

function GameDayRoute() {
  const { league, id } = Route.useParams();
  return <GameDayGuide league={league} eventId={id} />;
}
