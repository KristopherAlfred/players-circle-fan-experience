import { createFileRoute } from "@tanstack/react-router";
import { MyEventsPage } from "@/components/fancircle/MyEventsPage";
import { fanCircleHead } from "@/lib/fancircle/metadata";

export const Route = createFileRoute("/my-events")({
  head: () => fanCircleHead("My Events", "Find your FanCircle going and waitlist event plans in one session-only preview destination."),
  component: MyEventsPage,
});
