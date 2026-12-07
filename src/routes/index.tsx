import { createFileRoute } from "@tanstack/react-router";
import { FanCircleLanding } from "@/components/fancircle/FanCircleLanding";
import { fanCircleHead } from "@/lib/fancircle/metadata";

export const Route = createFileRoute("/")({
  head: () => fanCircleHead("FanCircle", "FanCircle by PlayersTV. Your teams, your people and your game-day community."),
  component: FanCircleLanding,
});
