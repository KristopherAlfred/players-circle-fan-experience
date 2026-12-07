import { SPONSORED_EVENT_PREVIEWS } from "@/lib/circleEvents/sponsoredEventPreviews";
import { PREVIEW_BOOKING, PREVIEW_CIRCLES } from "./previewFixtures";
import sportsBar from "@/assets/fancircle/sports-bar.png.asset.json";

/** Presentation references only: original IDs and destinations remain canonical. */
export const DISCOVERY_EVENTS = [
  { id: PREVIEW_BOOKING.eventId, title: "Cowboys Watch Party", city: "Chicago", category: "Watch Party", image: sportsBar.url, kind: "community" as const, status: "Draft · venue pending" },
  ...SPONSORED_EVENT_PREVIEWS.map(event => ({ id: event.id, title: event.title, city: event.city || "Location pending", category: event.event_type, image: event.hero_image_url || "", kind: "premium" as const, status: "Original design preview" })),
];

export function findDiscoveryEvents(query: string, city: string, kind = "all") {
  const normalizedCity = city.trim().toLowerCase();
  const normalizedQuery = query.trim().toLowerCase();
  return DISCOVERY_EVENTS.filter(event =>
    (!normalizedCity || normalizedCity === "all cities" || event.city.split(",")[0]?.trim().toLowerCase() === normalizedCity) &&
    (kind === "all" || kind === event.kind) &&
    `${event.title} ${event.city} ${event.category}`.toLowerCase().includes(normalizedQuery),
  );
}