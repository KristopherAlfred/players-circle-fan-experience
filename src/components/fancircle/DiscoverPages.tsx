import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, CalendarDays, CalendarPlus, Check, Clock, LayoutGrid, Map as MapIcon, MapPin, MoreHorizontal, Search, Shield, SlidersHorizontal, Star, Ticket, Tv, Users, Utensils, X } from "lucide-react";
import { DISCOVERY_CITIES, formatEventDate, type DiscoveryEvent } from "@/lib/fancircle/eventDiscovery";
import { DISCOVER_CATEGORIES, circlesNear, cityOf, discoverSections, featuredNear, localDay, ticketGames, upcomingEvents, watchPartiesNear, type DiscoverCategory, type WatchPartyCard } from "@/lib/fancircle/discoverHome";
import { NO_INTERESTS, feedLeagues, useFanInterests } from "@/lib/fancircle/fanInterests";
import { WATCH_PARTIES } from "@/lib/fancircle/watchParties";
import { TEAM_PROFILES, teamById, type TeamProfile } from "@/lib/fancircle/teamCatalog";
import { gameForTeam, type ScoreGame } from "@/lib/fancircle/scores";
import { gameTimeET, matchupTitle } from "@/lib/fancircle/tickets";
import { findVenues } from "@/lib/fancircle/venues.functions";
import type { Venue, WatchFilter } from "@/lib/fancircle/whereToWatch";
import { useFanCirclePreview } from "./PreviewContext";
import { DiscoveryEventDestination } from "./ReferenceEventCard";
import { EventDiscoveryExperience } from "./EventDiscovery";
import { CirclesPage } from "./SocialPages";
import { TicketsHome } from "./TicketPages";
import { useScores } from "./TeamLiveGame";
import { WhereToWatchPage } from "./WhereToWatch";
import { demoOffers, offerState, spreadOffers, type PromoFilter } from "@/lib/fancircle/offers";
import { OfferCard } from "./Deals";
import { DriftRail } from "./DriftRail";

export type DiscoverView = "map" | "calendar";
type Props = { view?: DiscoverView | undefined; category?: DiscoverCategory; onView?: (view?: DiscoverView) => void; onCategory?: (category: DiscoverCategory) => void };

const CATEGORY_ICON: Record<DiscoverCategory, typeof Tv> = { All: LayoutGrid, Circles: Users, "Watch Parties": Tv, "Where to Watch": Utensils, Tickets: Ticket, Events: CalendarDays, "Near You": MapPin, More: MoreHorizontal };
const logoFor = (event: DiscoveryEvent) => WATCH_PARTIES.find(p => p.id === event.id)?.logo ?? TEAM_PROFILES.find(t => event.teams.includes(t.name))?.logo;
const when = (event: DiscoveryEvent) => `${formatEventDate(event.date)}${event.time ? ` · ${event.time}` : ""}`;

function Section({ title, note, label, onAll, children }: { title: string; note?: string | undefined; label: string; onAll?: (() => void) | undefined; children: ReactNode }) {
  return <section className="fc-disc-section fc-dx-section" aria-label={label}>
    <div className="fc-dx-title"><h2>{title}</h2>{onAll && <button type="button" aria-label={`See all ${label}`} onClick={onAll}>See All<ArrowRight size={13} aria-hidden="true" /></button>}</div>
    {note && <small className="fc-dx-note">{note}</small>}
    {children}
  </section>;
}

/** One featured slide: copy on the left, the team logo (or the event's own photo) inside a tilted glass tile on the right. */
function SlideBody({ pill, title, meta, cta, logo, photo, first }: { pill: string; title: string; meta: string; cta: ReactNode; logo?: string | undefined; photo?: string | undefined; first: boolean }) {
  const cut = title.lastIndexOf(" "), short = cut > 0 && title.length <= 26;
  return <>
    {photo && <img className="fc-dx-slide-photo" src={photo} alt="" width={1536} height={1024} loading={first ? "eager" : "lazy"} fetchPriority={first ? "high" : "auto"} />}
    <span className="fc-dx-slide-pill"><i aria-hidden="true" />{pill}</span>
    <span className="fc-dx-slide-copy">
      <strong>{short ? <><em>{title.slice(0, cut)}</em>{title.slice(cut + 1)}</> : title}</strong>
      <small>{meta}</small>
      <span className="fc-dx-slide-cta">{cta}</span>
    </span>
    <span className="fc-dx-slide-glass" aria-hidden="true">{logo ? <img src={logo} alt="" loading={first ? "eager" : "lazy"} /> : photo ? <img className="is-photo" src={photo} alt="" loading="lazy" /> : <Tv size={34} />}</span>
    <span className="fc-dx-slide-go" aria-hidden="true"><ArrowRight size={15} /></span>
  </>;
}

function FeaturedCarousel({ team, joined, events }: { team: TeamProfile | undefined; joined: boolean; events: DiscoveryEvent[] }) {
  const rail = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const count = events.length + (team ? 1 : 0);
  const step = () => { const el = rail.current, first = el?.firstElementChild as HTMLElement | null; return el && first ? first.offsetWidth + 12 : 1; };
  return <>
    <div ref={rail} className="fc-disc-rail is-snap fc-dx-slides" onScroll={() => { const el = rail.current; if (el) setAt(Math.min(count - 1, Math.max(0, Math.round(el.scrollLeft / step())))); }}>
      {team && <Link to="/circles/$id" params={{ id: `fan-circle-${team.id}` }} className="fc-dx-slide">
        <SlideBody first pill="Featured Circle" title={team.name} meta={`${team.league} · ${team.place}`} logo={team.logo} cta={joined ? <><Check size={14} aria-hidden="true" />Joined</> : <><Users size={14} aria-hidden="true" />Join Circle</>} />
      </Link>}
      {events.map((event, i) => <DiscoveryEventDestination key={event.id} event={event} className="fc-dx-slide">
        <SlideBody first={!team && i === 0} pill={`Sample · ${event.category}`} title={event.title} meta={`${event.city} · ${when(event)}`} logo={logoFor(event)} photo={event.image} cta={event.isWatchParty ? "Join Watch Party" : "View Event"} />
      </DiscoveryEventDestination>)}
    </div>
    {count > 1 && <div className="fc-dx-dots">{Array.from({ length: count }, (_, i) => <button key={i} type="button" aria-label={`Show featured ${i + 1} of ${count}`} aria-current={at === i} className={at === i ? "is-on" : ""} onClick={() => rail.current?.scrollTo({ left: i * step(), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })} />)}</div>}
  </>;
}

function CircleTile({ team, joined }: { team: TeamProfile; joined: boolean }) {
  return <Link to="/circles/$id" params={{ id: `fan-circle-${team.id}` }} className="fc-dx-tile" aria-label={`${team.name} Fan Circle, ${team.place}${joined ? ", joined" : ""}`}>
    <img src={team.logo} alt="" loading="lazy" />
    <strong>{team.name}</strong>
    <small>{joined ? <><Check size={10} aria-hidden="true" />Joined</> : <><MapPin size={10} aria-hidden="true" />{cityOf(team.place)}</>}</small>
  </Link>;
}

function GameCard({ game, venue }: { game: ScoreGame; venue: string | null }) {
  return <Link to="/tickets/$league/$id" params={{ league: game.league, id: game.eventId }} search={{}} className="fc-dx-game">
    <span className="fc-dx-game-logos">{game.home.logo && <img src={game.home.logo} alt="" loading="lazy" />}<em>vs</em>{game.away.logo && <img src={game.away.logo} alt="" loading="lazy" />}</span>
    <span className="fc-dx-game-copy"><strong>{matchupTitle(game)}</strong><small><CalendarDays size={11} aria-hidden="true" />{gameTimeET(game.date)}</small><small><MapPin size={11} aria-hidden="true" />{venue ?? game.league}</small></span>
    <span className="fc-dx-go" aria-hidden="true"><Ticket size={14} /></span>
  </Link>;
}

function VenueTile({ venue }: { venue: Venue }) {
  return <Link to="/where-to-watch/$placeId" params={{ placeId: venue.id }} className="fc-dx-venue">
    {venue.photo ? <img src={venue.photo} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span className="fc-dx-venue-none" aria-hidden="true"><Utensils size={22} /></span>}
    <span className="fc-dx-venue-copy"><strong>{venue.name}</strong>
      <small>{venue.rating !== null && <><Star size={10} aria-hidden="true" />{venue.rating.toFixed(1)}</>}{venue.openNow !== null && <i className={venue.openNow ? "is-open" : ""}><Clock size={10} aria-hidden="true" />{venue.openNow ? "Open" : "Closed"}</i>}</small></span>
  </Link>;
}

function WatchCard({ card, games, going, compact = false }: { card: WatchPartyCard; games: ScoreGame[] | null; going: boolean; compact?: boolean }) {
  const { party, event } = card;
  const found = games ? gameForTeam(games, party.team) : undefined;
  // A matchup from the scores feed is shown only when this team plays on the party's own day.
  const game = !party.withTeam && found?.date && event.date === localDay(new Date(found.date)) ? found : undefined;
  const rival = game ? (game.home.name.toLowerCase() === party.team.toLowerCase() ? game.away : game.home) : undefined;
  const second = party.withLogo ?? rival?.logo;
  const left = Math.max(0, party.reserved - party.rsvps);
  return <Link to="/watch-parties/$id" params={{ id: party.id }} className={`fc-dx-party${compact ? " is-compact" : ""}${party.withTeam ? " is-joint" : ""}`}>
    <img className="fc-dx-party-photo" src={party.image} alt="" loading="lazy" />
    <span className="fc-dx-party-top">
      <span className="fc-dx-party-logos"><img src={party.logo} alt={party.team} loading="lazy" />{second && <img src={second} alt={party.withTeam ?? rival?.name ?? ""} loading="lazy" />}</span>
      <i>{party.withTeam ? "Joint watch party" : "Watch party"}</i>
    </span>
    <span className="fc-dx-party-copy">
      <small>{party.withTeam ? `${party.team} + ${party.withTeam}` : game ? matchupTitle(game) : party.team}</small>
      <strong>{party.title}</strong>
      <span><Utensils size={11} aria-hidden="true" />{party.venue}</span>
      <span><CalendarDays size={11} aria-hidden="true" />{when(event)}{compact ? "" : ` · ${party.city}`}</span>
      <em>{going && <><Check size={11} aria-hidden="true" />You're going · </>}{compact ? "Sample" : `Sample · ${party.rsvps} going · ${left} left`}</em>
    </span>
  </Link>;
}

function EventRow({ event }: { event: DiscoveryEvent }) {
  const date = event.date ? new Date(`${event.date}T12:00:00Z`) : null;
  return <DiscoveryEventDestination event={event} className="fc-disc-event">
    <span className="fc-disc-event-date">{date ? <><b>{date.getUTCDate()}</b>{new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(date)}</> : <b>—</b>}</span>
    <span className="fc-disc-event-copy"><small>Sample · {event.category}</small><strong>{event.title}</strong><em><MapPin size={10} aria-hidden="true" />{event.city}{event.time ? ` · ${event.time}` : ""}</em></span>
    <img src={event.image} alt="" width={1536} height={1024} loading="lazy" />
  </DiscoveryEventDestination>;
}

function DiscoverBrowse({ category = "All", onView, onCategory }: Props) {
  const p = useFanCirclePreview();
  const interests = useFanInterests() ?? NO_INTERESTS;
  const games = useScores();
  const navigate = useNavigate();
  const find = useServerFn(findVenues);
  const [query, setQuery] = useState("");
  const [today, setToday] = useState("");
  // The pages opened inside Discover keep their own filters here while the fan moves between categories.
  const [league, setLeague] = useState("All");
  const [watchFilter, setWatchFilter] = useState<WatchFilter>("For You");
  const [watchMore, setWatchMore] = useState<{ promo: PromoFilter; cuisine?: string; miles?: number }>({ promo: "All" });
  const [watchGame, setWatchGame] = useState<string | undefined>(undefined);
  useEffect(() => { setToday(localDay(new Date())); }, []);
  // Keep the chosen category fully in view inside its own row, without moving the page.
  const cats = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = cats.current, on = row?.querySelector<HTMLElement>(".is-on");
    if (!row || !on) return;
    const left = on.offsetLeft - row.offsetLeft - 14, right = left + on.offsetWidth + 28;
    if (left < row.scrollLeft) row.scrollLeft = left; else if (right > row.scrollLeft + row.clientWidth) row.scrollLeft = right - row.clientWidth;
  }, [category]);
  const city = p.watchPartyCity;
  const cities = useMemo(() => DISCOVERY_CITIES.includes(city) ? DISCOVERY_CITIES : [city, ...DISCOVERY_CITIES], [city]);
  const teamNames = useMemo(() => [...new Set([...p.followedTeams.flatMap(id => teamById(id)?.name ?? []), ...p.profile.teams])], [p.followedTeams, p.profile.teams]);
  const input = useMemo(() => ({ city, query, today, teamNames, interests }), [city, query, today, teamNames, interests]);
  const featured = useMemo(() => featuredNear(input), [input]);
  const watch = useMemo(() => watchPartiesNear(input, category === "Watch Parties" ? 60 : 10, category === "Watch Parties"), [input, category]);
  const events = useMemo(() => upcomingEvents(input, 40), [input]);
  const circles = useMemo(() => circlesNear(input), [input]);
  const tickets = useMemo(() => games ? ticketGames(games, city, teamNames, feedLeagues(interests).mine, query) : null, [games, city, teamNames, interests, query]);

  const sections = discoverSections(category), near = category === "Near You";
  // Same lookup the Where to Watch page makes for this city, so the two share one Google request.
  const venuesQ = useQuery({ queryKey: ["where-to-watch", city, ""], queryFn: () => find({ data: { city, query: "" } }), staleTime: 30 * 60_000, retry: false, enabled: sections.includes("restaurants") || sections.includes("deals") });
  const find_ = query.trim().toLowerCase();
  const venues = (venuesQ.data?.venues ?? []).filter(v => !find_ || `${v.name} ${v.kind ?? ""} restaurant bar`.toLowerCase().includes(find_)).slice(0, 8);
  // Demo offers on this city's Google-listed places, only the ones still usable; the row loops left for ever.
  const deals = useMemo(() => spreadOffers((venuesQ.data?.venues ?? []).flatMap(v => demoOffers(v, today)).filter(o => offerState(o, today) === "available" && (!find_ || `${o.title} ${o.venueName}`.toLowerCase().includes(find_)))).slice(0, 10), [venuesQ.data, today, find_]);
  const gameCards = (tickets ?? []).filter(t => !near || t.local).slice(0, 6);
  const away = (local: boolean) => local ? undefined : `Nothing in ${city} yet · showing other cities`;
  const show = {
    featured: sections.includes("featured") && ((circles.local && circles.items.length > 0) || featured.items.length > 0),
    deals: sections.includes("deals") && !!today && deals.length > 0,
    circles: sections.includes("circles") && circles.items.length > 0 && (!near || circles.local),
    tickets: sections.includes("tickets") && gameCards.length > 0,
    watch: sections.includes("watch") && watch.items.length > 0 && (!near || watch.local),
    restaurants: sections.includes("restaurants") && venues.length > 0,
    events: sections.includes("events") && events.items.length > 0 && (!near || events.local),
  };
  const nothing = sections.length > 0 && !Object.values(show).some(Boolean) && !(sections.includes("tickets") && !tickets) && !venuesQ.isFetching;
  const go = (next: DiscoverCategory) => () => onCategory?.(next);
  const embed = { query };

  return <section className="fc-disc fc-dx">
    <header className="fc-dx-hero">
      <div><p>Discover<i aria-hidden="true">·</i><span>{city}</span></p><h1><i>Find Your</i><b>Circle</b></h1><small>Teams, events, and fandom all in one place.</small></div>
      <div className="fc-dx-views">
        <button type="button" aria-label="Explore Map" onClick={() => onView?.("map")}><MapIcon size={17} aria-hidden="true" /></button>
        <button type="button" aria-label="Event Calendar" onClick={() => onView?.("calendar")}><CalendarDays size={17} aria-hidden="true" /></button>
      </div>
    </header>

    <div className="fc-dx-searchrow">
      <div className="fc-disc-search"><Search size={17} aria-hidden="true" /><input type="search" aria-label="Search Discover" placeholder="Search teams, events, or circles..." value={query} onChange={e => setQuery(e.target.value)} />{query && <button type="button" aria-label="Clear search" onClick={() => setQuery("")}><X size={14} /></button>}</div>
      <label className="fc-dx-filter"><SlidersHorizontal size={17} aria-hidden="true" />
        <select aria-label="Change your city" value={city} onChange={e => p.setWatchPartyCity(e.target.value)}>{cities.map(c => <option key={c}>{c}</option>)}</select></label>
    </div>
    <div ref={cats} className="fc-dx-cats" role="tablist" aria-label="Discover categories">{DISCOVER_CATEGORIES.map(name => { const Icon = CATEGORY_ICON[name]; return <button key={name} type="button" role="tab" aria-selected={category === name} className={category === name ? "is-on" : ""} onClick={() => onCategory?.(name)}><Icon size={17} aria-hidden="true" />{name}</button>; })}</div>

    {near && <p className="fc-dx-note is-lead"><MapPin size={11} aria-hidden="true" />Only what's in {city}, the city on your profile.</p>}

    {show.featured && <section className="fc-dx-section is-first" aria-label="Featured experiences">
      <FeaturedCarousel key={city} team={circles.local ? circles.items[0] : undefined} joined={circles.local && !!circles.items[0] && p.joined.includes(`fan-circle-${circles.items[0].id}`)} events={featured.items.slice(0, 4)} />
    </section>}
    {show.deals && <Section title="Game Day Deals" note={`Demo offers in ${city} · nothing to buy or redeem yet`} label="game day deals" onAll={() => { setWatchMore(prev => ({ ...prev, promo: "Deals Available" })); onCategory?.("Where to Watch"); }}>
      <DriftRail label="Game day deals" className="fc-dx-deals" count={deals.length} render={(copy, round) => deals.map(o => <div key={`${o.id}-${round}`} className="fc-dx-deal" aria-hidden={copy ? true : undefined} inert={copy}><OfferCard offer={o} today={today} compact /></div>)} />
    </Section>}
    {show.circles && <Section title={circles.local ? "Circles Near You" : "Circles"} note={circles.local ? undefined : `No team circles in ${city} yet · showing others`} label="circles near you" onAll={go("Circles")}>
      <div className="fc-disc-rail">{circles.items.map(team => <CircleTile key={team.id} team={team} joined={p.joined.includes(`fan-circle-${team.id}`)} />)}</div>
    </Section>}
    {show.tickets && <Section title="Upcoming Games & Tickets" label="upcoming games and tickets" onAll={go("Tickets")}>
      <div className="fc-disc-rail">{gameCards.map(({ game, venue }) => <GameCard key={game.id} game={game} venue={venue} />)}</div>
    </Section>}
    {show.watch && <Section title="Watch Parties" note={near ? "Samples · not live attendance" : away(watch.local) ?? "Samples · not live attendance"} label="watch parties" onAll={category === "Watch Parties" ? undefined : go("Watch Parties")}>
      {category === "Watch Parties"
        ? <div className="fc-dx-stack">{watch.items.map(card => <WatchCard key={card.party.id} card={card} games={games} going={p.eventRsvps[card.party.id] === "going"} />)}</div>
        : <div className="fc-disc-rail">{watch.items.slice(0, 8).map(card => <WatchCard key={card.party.id} compact card={card} games={games} going={p.eventRsvps[card.party.id] === "going"} />)}</div>}
    </Section>}
    {show.restaurants && <Section title="Restaurants & Sports Bars" note="From Google · a venue shows a game only once it confirms it" label="restaurants and sports bars" onAll={go("Where to Watch")}>
      <div className="fc-disc-rail">{venues.map(venue => <VenueTile key={venue.id} venue={venue} />)}</div>
    </Section>}
    {show.events && <Section title={events.local ? "Upcoming Local Events" : "Upcoming Events"} note={near ? "Samples · dates are not live" : away(events.local) ?? "Samples · dates are not live"} label="upcoming events" onAll={category === "Events" ? undefined : go("Events")}>
      <div className="fc-disc-events">{(category === "Events" ? events.items : events.items.slice(0, 8)).map(event => <EventRow key={event.id} event={event} />)}</div>
    </Section>}
    {category === "Watch Parties" && <Link to="/watch-parties/new" className="fc-dx-link"><span><Tv size={15} aria-hidden="true" /></span><strong>Host a watch party</strong><ArrowRight size={14} aria-hidden="true" /></Link>}
    {category === "Events" && <button type="button" className="fc-dx-link" onClick={() => onView?.("calendar")}><span><CalendarDays size={15} aria-hidden="true" /></span><strong>Open the Event Calendar</strong><ArrowRight size={14} aria-hidden="true" /></button>}

    {category === "Circles" && <div className="fc-dx-embed"><CirclesPage embedded={embed} /></div>}
    {category === "Where to Watch" && <div className="fc-dx-embed"><WhereToWatchPage embedded={embed} filter={watchFilter} promo={watchMore.promo} cuisine={watchMore.cuisine} miles={watchMore.miles} game={watchGame} onRefine={patch => { if (patch.filter !== undefined) setWatchFilter(patch.filter); setWatchMore(prev => {
      const next = { ...prev };
      if (patch.promo !== undefined) next.promo = patch.promo;
      if (patch.cuisine !== undefined) { if (patch.cuisine === null) delete next.cuisine; else next.cuisine = patch.cuisine; }
      if (patch.miles !== undefined) { if (patch.miles === null) delete next.miles; else next.miles = patch.miles; }
      return next;
    }); }} onGame={setWatchGame}
      onView={next => { if (next) void navigate({ to: "/where-to-watch", search: { view: "map" } }); }} /></div>}
    {category === "Tickets" && <div className="fc-dx-embed"><TicketsHome league={league} onLeague={setLeague} query={query} /></div>}

    {category === "More" && <nav className="fc-dx-more" aria-label="More on FanCircle">
      <button type="button" className="fc-dx-link" onClick={() => onView?.("map")}><span><MapIcon size={15} aria-hidden="true" /></span><strong>Explore Map</strong><ArrowRight size={14} aria-hidden="true" /></button>
      <button type="button" className="fc-dx-link" onClick={() => onView?.("calendar")}><span><CalendarDays size={15} aria-hidden="true" /></span><strong>Event Calendar</strong><ArrowRight size={14} aria-hidden="true" /></button>
      <Link to="/watch-parties/new" className="fc-dx-link"><span><Tv size={15} aria-hidden="true" /></span><strong>Host a watch party</strong><ArrowRight size={14} aria-hidden="true" /></Link>
      <Link to="/my-events" className="fc-dx-link"><span><CalendarPlus size={15} aria-hidden="true" /></span><strong>My Events</strong><ArrowRight size={14} aria-hidden="true" /></Link>
      <Link to="/teams" className="fc-dx-link"><span><Shield size={15} aria-hidden="true" /></span><strong>All team profiles</strong><ArrowRight size={14} aria-hidden="true" /></Link>
    </nav>}

    {nothing && <div className="fc-disc-none"><Search size={22} aria-hidden="true" /><h2>{near && !query.trim() ? `Nothing in ${city} yet` : "Nothing matches yet"}</h2><p>{near && !query.trim() ? "Change your city with the round button by the search bar, or browse All." : "Try another search, category or city."}</p></div>}
    {sections.length > 0 && <p className="fc-disc-foot">Cards marked Sample are illustrations, not live events or attendance. Games and times come from the live scores feed; restaurants and ratings come from Google.</p>}
  </section>;
}

export function DiscoverPage(props: Props) {
  const [localView, setLocalView] = useState<DiscoverView | undefined>(undefined);
  const [localCategory, setLocalCategory] = useState<DiscoverCategory>("All");
  const view = props.onView ? props.view : localView, onView = props.onView ?? setLocalView;
  if (view) return <EventDiscoveryExperience view={view === "map" ? "Map" : "Calendar"} onBack={() => onView(undefined)} />;
  return <DiscoverBrowse category={props.onCategory ? props.category ?? "All" : localCategory} onView={onView} onCategory={props.onCategory ?? setLocalCategory} />;
}
