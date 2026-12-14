import { Link } from "@tanstack/react-router";
import { MapPin } from "lucide-react";
import { formatEventDate, type DiscoveryEvent } from "@/lib/fancircle/eventDiscovery";
import { ExclusiveBadge, ExclusiveEventLink } from "./ExclusiveAccess";
import { CircleEventCard } from "@/components/circleEvents/CircleEventCard";
import { sponsoredEventPreviewById } from "@/lib/circleEvents/sponsoredEventPreviews";

type Event = DiscoveryEvent;
const TONES = ["red", "blue", "silver", "wine"] as const;
/** A steady colour wash per event, so neighbouring cards differ but one event always looks the same. */
export const cardTone = (id: string) => TONES[[...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % TONES.length] ?? "red";
export function DiscoveryEventDestination({ event, children, className }: { event: Event; children: React.ReactNode; className?: string }) {
  return event.kind === "premium" ? <ExclusiveEventLink id={event.id} className={className}>{children}</ExclusiveEventLink> : <Link to="/watch-parties/$id" params={{ id: event.id }} className={className}>{children}</Link>;
}
export function ReferenceEventCard({ event, featured = false }: { event: Event; featured?: boolean }) {
  const sponsored = event.kind === "premium" ? sponsoredEventPreviewById(event.id) : undefined;
  if (sponsored) return <DiscoveryEventDestination event={event} className={`fc-reference-event fc-sponsored-reference${featured ? " fc-reference-featured" : ""}`}><CircleEventCard ev={sponsored} /></DiscoveryEventDestination>;
  return <DiscoveryEventDestination event={event} className={`fc-reference-event${featured ? " fc-reference-featured" : ""}`}><div className="fc-reference-event-media" data-tone={cardTone(event.id)}><img src={event.image} alt={event.title} loading="lazy" /><i className="fc-reference-event-glow" aria-hidden="true" /></div>{event.kind === "premium" ? <ExclusiveBadge small /> : <span className="fc-public-badge">{event.isWatchParty ? "Watch party" : "Local event"}</span>}<div className="fc-reference-event-copy"><h3>{event.title}</h3><span className="fc-reference-event-date">{formatEventDate(event.date)}{event.time ? ` · ${event.time}` : ""}</span><div className="fc-reference-event-foot"><p><MapPin size={11} />{event.city}</p><small>{event.status}</small></div></div></DiscoveryEventDestination>;
}