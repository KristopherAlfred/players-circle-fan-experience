import { createFileRoute } from "@tanstack/react-router";
import { FanCircleLanding } from "@/components/fancircle/FanCircleLanding";
import { fanCircleHead } from "@/lib/fancircle/metadata";
import { getLandingAccess } from '@/lib/site-gate.functions';

export const Route = createFileRoute("/")({
  loader: () => getLandingAccess(),
  head: () => fanCircleHead("FanCircle", "FanCircle by PlayersTV. Your teams, your people and your game-day community."),
  component: () => <FanCircleLanding tagline={Route.useLoaderData().tagline} />,
});
