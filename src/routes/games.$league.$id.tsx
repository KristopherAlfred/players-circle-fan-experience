import { createFileRoute } from "@tanstack/react-router";
import { GameCenterPage } from "@/components/fancircle/GameCenterPage";
import { fanCircleHead } from "@/lib/fancircle/metadata";

export const Route = createFileRoute("/games/$league/$id")({
  head: () => fanCircleHead("Game Center", "Scores, highlights and a fan circle rivalry for this game."),
  component: GameRoute,
});

function GameRoute() {
  const { league, id } = Route.useParams();
  return <GameCenterPage league={league} eventId={id} />;
}
