import { createFileRoute } from "@tanstack/react-router";
import { FanEventContent } from "@/components/circleEvents/FanEventContent";

export const Route = createFileRoute("/e/$id")({
  head: () => ({ meta: [
    { title: "Players Circle Event" },
    { name: "description", content: "RSVP to an athlete-hosted Players Circle experience." },
    { property: "og:title", content: "Players Circle Event" },
    { property: "og:description", content: "RSVP to an athlete-hosted Players Circle experience." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: FanEventPage,
});

function FanEventPage() {
  const { id } = Route.useParams();
  return <main className="min-h-screen bg-dt-bg"><div className="mx-auto max-w-md"><FanEventContent id={id} /></div></main>;
}
