import { createFileRoute } from "@tanstack/react-router";
import { FanHome } from "@/components/fancircle/FanHome";
import { fanCircleHead } from "@/lib/fancircle/metadata";

export const Route = createFileRoute("/home")({
  head: () => fanCircleHead("Home", "Game tickets, watch parties, restaurants, live scores and your next game on FanCircle by PlayersTV."),
  component: FanHome,
});
