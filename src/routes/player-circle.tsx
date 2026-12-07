import { createFileRoute } from "@tanstack/react-router";
import { PlayersCircleHome } from "@/components/fancircle/PlayersCircleHome";
import { fanCircleHead } from "@/lib/fancircle/metadata";
export const Route = createFileRoute("/player-circle")({ head: () => fanCircleHead("Player Circle Premium", "Original athlete-led experience previews inside FanCircle. Membership Coming Soon."), component: PlayersCircleHome });