import { createFileRoute } from "@tanstack/react-router";
import { BioLinkRedirectPage } from "@/pages/BioLinkRedirectPage";

export const Route = createFileRoute("/bio-link/$handle")({
  head: () => ({
    meta: [
      { title: 'Athlete Bio Link · Players Circle' },
      { name: "description", content: 'Explore an athlete’s latest content and links.' },
      { property: "og:title", content: 'Athlete Bio Link · Players Circle' },
      { property: "og:description", content: 'Explore an athlete’s latest content and links.' },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BioLinkRedirectPage,
});
