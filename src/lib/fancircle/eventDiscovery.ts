import { SPONSORED_EVENT_PREVIEWS } from "@/lib/circleEvents/sponsoredEventPreviews";
import { PREVIEW_BOOKING, PREVIEW_CIRCLES } from "./previewFixtures";
import { WATCH_PARTIES } from "./watchParties";

/** Presentation references only: original IDs and destinations remain canonical. */
export const DISCOVERY_EVENTS = [
  ...WATCH_PARTIES.map(party => ({ id: party.id, title: party.title, city: party.city.split(",")[0] ?? party.city, category: "Watch Party", image: party.image, kind: "community" as const, status: party.canonical ? "Draft · venue pending" : "Illustrative preview" })),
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