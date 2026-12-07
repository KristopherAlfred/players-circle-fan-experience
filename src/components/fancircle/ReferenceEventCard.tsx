import { Link } from "@tanstack/react-router";
import { Crown, MapPin, LockKeyhole, ArrowUpRight } from "lucide-react";
import { formatEventDate, type DiscoveryEvent } from "@/lib/fancircle/eventDiscovery";
import { ExclusiveBadge, ExclusiveEventLink } from "./ExclusiveAccess";
import { CircleEventCard } from "@/components/circleEvents/CircleEventCard";
import { sponsoredEventPreviewById } from "@/lib/circleEvents/sponsoredEventPreviews";

type Event = DiscoveryEvent;
export function DiscoveryEventDestination({ event, children, className }: { event: Event; children: React.ReactNode; className?: string }) {
  return event.kind === "premium" ? <ExclusiveEventLink id={event.id} className={className}>{children}</ExclusiveEventLink> : <Link to="/watch-parties/$id" params={{ id: event.id }} className={className}>{children}</Link>;
}
export function ReferenceEventCard({ event, featured = false }: { event: Event; featured?: boolean }) {
  const sponsored = event.kind === "premium" ? sponsoredEventPreviewById(event.id) : undefined;
  if (sponsored) return <DiscoveryEventDestination event={event} className={`fc-reference-event fc-sponsored-reference${featured ? " fc-reference-featured" : ""}`}><CircleEventCard ev={sponsored} /></DiscoveryEventDestination>;
  return <DiscoveryEventDestination event={event} className={`fc-reference-event${featured ? " fc-reference-featured" : ""}`}><div className="fc-reference-event-media"><img src={event.image} alt={event.title} loading="lazy" /></div>{event.kind === "premium" ? <ExclusiveBadge small /> : <span className="fc-public-badge"><Crown size={11} />{event.isWatchParty ? "Watch party" : "Local event"}</span>}<div className="fc-reference-event-copy"><h3>{event.title}</h3><p><MapPin size={12} />{event.city}</p><span className="fc-reference-event-date">{formatEventDate(event.date)}{event.time ? ` · ${event.time}` : ""}</span><small>{event.status}</small></div><span className="fc-reference-event-action" aria-hidden="true">{event.kind === "premium" ? <LockKeyhole size={15} /> : <ArrowUpRight size={16} />}</span></DiscoveryEventDestination>;
}