import { createFileRoute } from "@tanstack/react-router";
import { FeedPage } from "@/components/fancircle/SocialPages";
import { fanCircleHead } from "@/lib/fancircle/metadata";

export const Route = createFileRoute("/")({
  head: () => fanCircleHead("Fan Feed", "FanCircle by PlayersTV: fan conversations, profiles, communities and public experiences."),
  component: FeedPage,
});
