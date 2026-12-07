import { Link } from "@tanstack/react-router";
import { Crown, MapPin, LockKeyhole } from "lucide-react";
import type { DISCOVERY_EVENTS } from "@/lib/fancircle/eventDiscovery";
import { ExclusiveBadge, ExclusiveEventLink } from "./ExclusiveAccess";

type Event = typeof DISCOVERY_EVENTS[number];
function Destination({ event, children, className }: { event: Event; children: React.ReactNode; className?: string }) {
  return event.kind === "premium" ? <ExclusiveEventLink id={event.id} className={className}>{children}</ExclusiveEventLink> : <Link to="/watch-parties/$id" params={{ id: event.id }} className={className}>{children}</Link>;
}
export function ReferenceEventCard({ event, featured = false }: { event: Event; featured?: boolean }) {
  return <Destination event={event} className={`fc-reference-event${featured ? " fc-reference-featured" : ""}`}><img src={event.image} alt={event.title} loading="lazy" /><div className="fc-reference-event-copy">{event.kind === "premium" ? <ExclusiveBadge small /> : <span className="fc-public-badge"><Crown size={11} />Watch party</span>}<h3>{event.title}</h3><p><MapPin size={12} />{event.city}</p><small>{event.status}</small></div>{event.kind === "premium" && <LockKeyhole className="fc-reference-lock" size={16} />}</Destination>;
}