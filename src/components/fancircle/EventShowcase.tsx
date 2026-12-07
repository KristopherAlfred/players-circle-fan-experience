import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, ChevronLeft, ChevronRight, MapPin, Search, Ticket, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ExclusiveBadge, ExclusiveEventLink } from "./ExclusiveAccess";
import { DISCOVERY_EVENTS, findDiscoveryEvents } from "@/lib/fancircle/eventDiscovery";

type DiscoveryEvent = typeof DISCOVERY_EVENTS[number];
function EventLink({ event, children, className }: { event: DiscoveryEvent; children: React.ReactNode; className?: string }) {
  return event.kind === "community"
    ? <Link to="/watch-parties/$id" params={{ id: event.id }} className={className}>{children}</Link>
    : <ExclusiveEventLink id={event.id} className={className}>{children}</ExclusiveEventLink>;
}

export function EventShowcase({ kind = "all", compact = false }: { kind?: "all" | "community" | "premium"; compact?: boolean }) {
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("Chicago");
  const [selected, setSelected] = useState(0);
  const results = findDiscoveryEvents(query, city, kind);
  const hero = results[selected % Math.max(results.length, 1)];
  const otherEvents = findDiscoveryEvents(query, "All cities", kind).filter(event => !results.some(local => local.id === event.id));
  return <section className={`fc-event-showcase${compact ? " fc-event-showcase-compact" : ""}`} aria-label="Featured events">
    <div className="fc-event-search"><Search size={18} /><input aria-label="Search events" placeholder="Search events, teams, experiences" value={query} onChange={e => { setQuery(e.target.value); setSelected(0); }} />{query && <Button variant="ghost" size="icon" aria-label="Clear event search" onClick={() => setQuery("")}><X size={16} /></Button>}</div>
    <div className="fc-location-line"><MapPin size={14} /><label htmlFor={compact ? "landing-event-city" : "event-city"}>Explore</label><select id={compact ? "landing-event-city" : "event-city"} aria-label="Event city" value={city} onChange={e => { setCity(e.target.value); setSelected(0); }}>{["Chicago", "Austin", "Dallas", "Frisco", "Waco", "Houston", "All cities"].map(value => <option key={value}>{value}</option>)}</select><span>Design previews</span></div>
    <div className="fc-event-section-heading"><div><p className="fc-eyebrow">YOUR CITY. YOUR NEXT MOMENT.</p><h1>Featured events</h1></div><Ticket size={22} /></div>
    {hero ? <article className="fc-featured-event"><img src={hero.image} alt={hero.title} /><div className="fc-event-film" />{hero.kind === "premium" ? <span className="fc-event-badge-slot"><ExclusiveBadge /></span> : <span className="fc-event-badge">FANCIRCLE PUBLIC</span>}<div className="fc-featured-copy"><small>{hero.status}</small><h2>{hero.title}</h2><p><MapPin size={14} />{hero.city} <span>·</span> {hero.category}</p><Button asChild><EventLink event={hero}>View event<ArrowUpRight size={16} /></EventLink></Button></div>{results.length > 1 && <div className="fc-featured-pagination"><Button variant="ghost" size="icon" aria-label="Previous featured event" onClick={() => setSelected((selected + results.length - 1) % results.length)}><ChevronLeft /></Button><span>{selected % results.length + 1} / {results.length}</span><Button variant="ghost" size="icon" aria-label="Next featured event" onClick={() => setSelected((selected + 1) % results.length)}><ChevronRight /></Button></div>}</article> : <div className="fc-events-unavailable"><MapPin /><h3>No matching events in {city}</h3><p>Live local availability awaits the company connection.</p><Button variant="outline" onClick={() => { setCity("All cities"); setQuery(""); }}>Explore all cities</Button></div>}
    <p className="fc-event-availability">Preview only · no confirmed local events or live RSVPs.</p>
    {!compact && <><div className="fc-rail-heading"><h2>{city === "All cities" ? "Explore experiences" : "Beyond your city"}</h2><span>{otherEvents.length || results.length} previews</span></div><div className="fc-cinematic-rail">{(otherEvents.length ? otherEvents : results).map(event => <EventLink className="fc-cinematic-poster" event={event} key={event.id}><img src={event.image} alt={event.title} /><div className="fc-poster-copy">{event.kind === "premium" ? <ExclusiveBadge small /> : <small>FANCIRCLE PUBLIC</small>}<h3>{event.title}</h3><p><MapPin size={12} />{event.city}</p><span>{event.status}</span></div><ArrowUpRight className="fc-poster-arrow" size={17} /></EventLink>)}</div></>}
  </section>;
}