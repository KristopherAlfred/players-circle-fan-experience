import { createFileRoute } from "@tanstack/react-router";
import { FeedPage } from "@/components/fancircle/SocialPages";
import { fanCircleHead } from "@/lib/fancircle/metadata";

export const Route = createFileRoute("/feed")({
  head: () => fanCircleHead("Fan Feed", "Fan conversations, communities and game-day moments on FanCircle by PlayersTV."),
  component: FeedPage,
});