import { BadgeCheck } from "lucide-react";
import { homeCircleEvents, useHomeCircle } from "@/lib/fancircle/homeCircle";
import { teamById } from "@/lib/fancircle/teamCatalog";
import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, Compass, Crown, Info, List, LockKeyhole, Map as MapIcon, MapPin, Navigation, Search, SlidersHorizontal, Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DISCOVERY_EVENTS,
  DEFAULT_DISCOVERY_DATE,
  DISCOVERY_CITIES,
  DISCOVERY_DATE_OPTIONS,
  DISCOVERY_SPORTS,
  DISCOVERY_TEAMS,
  filterDiscoveryEvents,
  formatEventDate,
  type DiscoveryEvent,
  type DiscoveryFilters,
} from "@/lib/fancircle/eventDiscovery";
import { DiscoveryEventDestination, ReferenceEventCard } from "./ReferenceEventCard";
import { EmptyState } from "./SocialControls";
import { TeamRail } from "./TeamProfiles";
import { EventDiscoveryMap } from "./EventDiscoveryMap";

type DiscoveryView = "Calendar" | "Explore" | "Map";

function EventBadges({ event }: { event: DiscoveryEvent }) {
  return <div className="fc-discovery-badges">
    {event.kind === "premium" ? <span className="fc-discovery-premium"><Crown size={10} />Players Circle</span> : <span><Utensils size={10} />{event.category}</span>}
    {event.isFree === true && <span className="fc-discovery-free">Free</span>}
  </div>;
}

function DiscoveryRow({ event }: { event: DiscoveryEvent }) {
  return <DiscoveryEventDestination event={event} className="fc-discovery-row">
    <img src={event.image} alt="" loading="lazy" />
    <div className="fc-discovery-row-copy">
      <EventBadges event={event} />
      <h3>{event.title}</h3>
      <p><MapPin size={11} />{event.city}</p>
      <small><CalendarDays size={11} />{formatEventDate(event.date)}{event.time ? ` · ${event.time}` : ""}</small>
      <span className="fc-discovery-row-status">{event.status}</span>
    </div>
    <span className="fc-discovery-row-action" aria-hidden="true">{event.kind === "premium" ? <LockKeyhole size={15} /> : <ArrowUpRight size={16} />}</span>
  </DiscoveryEventDestination>;
}

function QuickFilters({ filters, onChange, onReset }: { filters: DiscoveryFilters; onChange: <K extends keyof DiscoveryFilters>(key: K, value: DiscoveryFilters[K]) => void; onReset: () => void }) {
  const all = (!filters.kind || filters.kind === "all") && !filters.freeOnly && !filters.watchPartiesOnly && !filters.restaurantsOnly;
  return <div className="fc-discovery-quick-filters" aria-label="Quick event filters">
    <Button variant="outline" aria-pressed={all} className={all ? "fc-selected" : ""} onClick={onReset}>All</Button>
    <Button variant="outline" aria-pressed={!!filters.freeOnly} className={filters.freeOnly ? "fc-selected" : ""} onClick={() => onChange("freeOnly", !filters.freeOnly)}>Free</Button>
    <Button variant="outline" aria-pressed={!!filters.watchPartiesOnly} className={filters.watchPartiesOnly ? "fc-selected" : ""} onClick={() => onChange("watchPartiesOnly", !filters.watchPartiesOnly)}>Watch Parties</Button>
    <Button variant="outline" aria-pressed={!!filters.restaurantsOnly} className={filters.restaurantsOnly ? "fc-selected" : ""} onClick={() => onChange("restaurantsOnly", !filters.restaurantsOnly)}>Restaurants</Button>
    <Button variant="outline" aria-pressed={filters.kind === "premium"} className={filters.kind === "premium" ? "fc-selected" : ""} onClick={() => onChange("kind", filters.kind === "premium" ? "all" : "premium")}><Crown size={11} />Players Circle</Button>
  </div>;
}

export function EventDiscoveryExperience() {
  const [view, setView] = useState<DiscoveryView>("Explore");
  const [filters, setFilters] = useState<DiscoveryFilters>({ kind: "all", city: "All cities", team: "All teams", sport: "All sports", date: "" });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(DEFAULT_DISCOVERY_DATE);
  const [mapMode, setMapMode] = useState<"Map" | "List">("Map");
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  // Verified fans see their own circle's events only.
  const home = useHomeCircle(); const homeTeam = home ? teamById(home) : undefined;
  const circleEvents = useMemo(() => home ? homeCircleEvents(home) : undefined, [home]);
  const results = useMemo(() => filterDiscoveryEvents(filters, circleEvents), [filters, circleEvents]);
  const calendarResults = useMemo(() => filterDiscoveryEvents({ ...filters, date: selectedDate }, circleEvents), [filters, selectedDate, circleEvents]);
  const pendingResults = useMemo(() => filterDiscoveryEvents({ ...filters, date: "" }, circleEvents).filter(event => !event.date), [filters, circleEvents]);
  const mappable = results.filter(event => event.location);
  const selectedMapEvent = mappable.find(event => event.id === selectedEventId) ?? mappable[0];
  const selectedDateIndex = Math.max(0, DISCOVERY_DATE_OPTIONS.indexOf(selectedDate));
  const advancedCount = [filters.city && filters.city !== "All cities", filters.team && filters.team !== "All teams", filters.sport && filters.sport !== "All sports", filters.date].filter(Boolean).length;

  const updateFilter = <K extends keyof DiscoveryFilters>(key: K, value: DiscoveryFilters[K]) => setFilters(current => ({ ...current, [key]: value }));
  const resetQuickFilters = () => setFilters(current => ({ ...current, kind: "all", freeOnly: false, watchPartiesOnly: false, restaurantsOnly: false }));
  const clearAll = () => setFilters({ kind: "all", city: "All cities", team: "All teams", sport: "All sports", date: "" });
  const moveDate = (direction: number) => {
    const next = DISCOVERY_DATE_OPTIONS[Math.min(DISCOVERY_DATE_OPTIONS.length - 1, Math.max(0, selectedDateIndex + direction))];
    if (next) setSelectedDate(next);
  };

  return <section className="fc-event-discovery">
    <header className="fc-discovery-heading"><div><p className="fc-eyebrow">YOUR NEXT GAME DAY</p><h1>Discover</h1><p>Find your people. Find your moment.</p></div><span className="fc-discovery-count">{results.length}<small>previews</small></span></header>
    <div className="fc-discovery-view-tabs" role="tablist" aria-label="Event discovery views">
      {([{ label: "Calendar", icon: CalendarDays }, { label: "Explore", icon: Compass }, { label: "Map", icon: MapIcon }] as const).map(item => <Button key={item.label} variant="ghost" role="tab" aria-selected={view === item.label} className={view === item.label ? "fc-active" : ""} onClick={() => setView(item.label)}><item.icon size={16} />{item.label}</Button>)}
    </div>
    {homeTeam && <p className="fc-verified-chip"><BadgeCheck size={13} />Verified fan · {homeTeam.name} circle events only</p>}
    <p className="fc-discovery-sample"><Info size={12} />Sample events and previews · dates, locations and availability are not live</p>
    <QuickFilters filters={filters} onChange={updateFilter} onReset={resetQuickFilters} />

    <div className="fc-discovery-view-panel" role="tabpanel" aria-label={view} key={view}>
      {view === "Calendar" && <>
        <div className="fc-calendar-strip" aria-label="Choose an event date">{DISCOVERY_DATE_OPTIONS.map(date => {
          const value = new Date(`${date}T12:00:00Z`);
          const weekday = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" }).format(value);
          const month = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(value);
          const count = filterDiscoveryEvents({ ...filters, date }, circleEvents).length;
          return <button type="button" key={date} className={selectedDate === date ? "fc-active" : ""} aria-pressed={selectedDate === date} onClick={() => setSelectedDate(date)}><small>{weekday}</small><strong>{value.getUTCDate()}</strong><span>{month}</span><i aria-label={`${count} events`}>{count}</i></button>;
        })}</div>
        <div className="fc-calendar-day-heading"><Button variant="ghost" size="icon" aria-label="Previous event date" disabled={selectedDateIndex === 0} onClick={() => moveDate(-1)}><ChevronLeft /></Button><div><p>SELECTED DAY</p><h2>{formatEventDate(selectedDate, true)}</h2></div><Button variant="ghost" size="icon" aria-label="Next event date" disabled={selectedDateIndex === DISCOVERY_DATE_OPTIONS.length - 1} onClick={() => moveDate(1)}><ChevronRight /></Button></div>
        <div className="fc-discovery-list">{calendarResults.map(event => <DiscoveryRow event={event} key={event.id} />)}</div>
        {!calendarResults.length && <EmptyState title="A quieter game day" text="No sample events match this date and your filters. Try another day or reset the filters." />}
        {!!pendingResults.length && <section className="fc-discovery-pending"><div className="fc-rail-heading"><h2>Date pending</h2><span>{pendingResults.length}</span></div><p>These previews have no confirmed or suggested date.</p><div className="fc-discovery-list">{pendingResults.map(event => <DiscoveryRow event={event} key={event.id} />)}</div></section>}
      </>}

      {view === "Explore" && <>
        <div className="fc-discovery-search"><Search size={17} /><input aria-label="Search all discovery events" placeholder="Search teams, sports, events or cities" value={filters.query ?? ""} onChange={event => updateFilter("query", event.target.value)} /><Button variant="ghost" size="icon" aria-label="Toggle advanced event filters" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(!filtersOpen)}><SlidersHorizontal size={17} />{advancedCount > 0 && <span>{advancedCount}</span>}</Button></div>
        {filtersOpen && <div className="fc-discovery-advanced">
          {!homeTeam && <label>City<select aria-label="Filter events by city" value={filters.city} onChange={event => updateFilter("city", event.target.value)}><option>All cities</option>{DISCOVERY_CITIES.map(city => <option key={city}>{city}</option>)}</select></label>}
          {!homeTeam && <label>Team<select aria-label="Filter events by team" value={filters.team} onChange={event => updateFilter("team", event.target.value)}><option>All teams</option>{DISCOVERY_TEAMS.map(team => <option key={team}>{team}</option>)}</select></label>}
          {!homeTeam && <label>Sport<select aria-label="Filter events by sport" value={filters.sport} onChange={event => updateFilter("sport", event.target.value)}><option>All sports</option>{DISCOVERY_SPORTS.map(sport => <option key={sport}>{sport}</option>)}</select></label>}
          <label>Date<select aria-label="Filter events by date" value={filters.date} onChange={event => updateFilter("date", event.target.value)}><option value="">All dates</option>{DISCOVERY_DATE_OPTIONS.map(date => <option value={date} key={date}>{formatEventDate(date)}</option>)}</select></label>
          <Button variant="ghost" onClick={clearAll}>Clear all filters</Button>
        </div>}
        <div className="fc-discovery-results-heading"><div><p className="fc-eyebrow">CURATED FOR EVERY FAN</p><h2>Find your next experience</h2></div><span>{results.length} results</span></div>
        <div className="fc-discovery-results">{results.map(event => <ReferenceEventCard event={event} key={event.id} />)}</div>
        {!results.length && <EmptyState title="No matching experiences" text="Try another team, sport, city or date, or clear your filters." />}
        <p className="fc-demo-note">Original sponsor cards and canonical event destinations preserved · no live availability</p>
        {!homeTeam && <TeamRail />}
        <Button variant="outline" asChild className="fc-host-link"><Link to="/watch-parties/new"><CalendarDays size={17} />Host a watch party<ArrowUpRight size={15} /></Link></Button>
      </>}

      {view === "Map" && <>
        <div className="fc-map-toolbar">{homeTeam ? <span /> : <label><MapPin size={13} /><select aria-label="Map city" value={filters.city} onChange={event => updateFilter("city", event.target.value)}><option>All cities</option>{DISCOVERY_CITIES.map(city => <option key={city}>{city}</option>)}</select></label>}<div className="fc-map-list-toggle" aria-label="Map or list display"><Button variant="ghost" className={mapMode === "Map" ? "fc-active" : ""} aria-pressed={mapMode === "Map"} onClick={() => setMapMode("Map")}><MapIcon size={13} />Map</Button><Button variant="ghost" className={mapMode === "List" ? "fc-active" : ""} aria-pressed={mapMode === "List"} onClick={() => setMapMode("List")}><List size={13} />List</Button></div></div>
        {mapMode === "Map" && mappable.length > 0 && <div className="fc-map-experience">
          <EventDiscoveryMap events={mappable} selectedId={selectedMapEvent?.id ?? null} onSelect={setSelectedEventId} />
          {selectedMapEvent && <div className="fc-map-preview-wrap" key={selectedMapEvent.id}><DiscoveryRow event={selectedMapEvent} />{selectedMapEvent.location && <a className="fc-map-directions" href={`https://www.google.com/maps/dir/?api=1&destination=${selectedMapEvent.location.lat},${selectedMapEvent.location.lng}`} target="_blank" rel="noopener noreferrer"><Navigation size={14} />Directions<small>to {selectedMapEvent.city} · approximate</small></a>}</div>}
        </div>}
        {(mapMode === "List" || !mappable.length) && <div className="fc-discovery-list fc-map-list">{results.map(event => <DiscoveryRow event={event} key={event.id} />)}</div>}
        {!results.length && <EmptyState title="No nearby previews" text="Try a different city or reset the event filters." />}
        {mapMode === "Map" && results.length > 0 && !mappable.length && <EmptyState title="Map positions pending" text="These previews have no sample city coordinates. Switch to List to browse them." />}
        <p className="fc-discovery-map-note"><Info size={12} />Pins use approximate sample city positions, not venue addresses. Events without coordinates remain in List.</p>
      </>}
    </div>
  </section>;
}
