import { createFileRoute } from "@tanstack/react-router";
import { FanAppPublicPage } from "@/pages/FanAppPublicPage";

export const Route = createFileRoute("/app/$slug")({
  head: () => ({
    meta: [
      { title: "Players Circle Fan Experience" },
      { name: "description", content: "Connect with your favorite athletes and networks through their personalized Players Circle fan experience." },
      { property: "og:title", content: "Players Circle Fan Experience" },
      { property: "og:description", content: "Connect with your favorite athletes and networks through their personalized Players Circle fan experience." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FanAppPublicPage,
});
