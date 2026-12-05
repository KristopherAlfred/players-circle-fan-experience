import { createFileRoute } from "@tanstack/react-router";
import { FanAppPublicPage } from "@/pages/FanAppPublicPage";

export const Route = createFileRoute("/fan-app/$slug")({
  head: () => ({
    meta: [
      { title: "Athlete Fan App · Players Circle" },
      { name: "description", content: "Exclusive athlete videos, news, live sessions, social updates and member access." },
      { property: "og:title", content: "Athlete Fan App · Players Circle" },
      { property: "og:description", content: "Exclusive athlete videos, news, live sessions, social updates and member access." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FanAppPublicPage,
});
