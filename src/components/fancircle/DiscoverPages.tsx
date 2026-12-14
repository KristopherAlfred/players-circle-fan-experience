import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, CalendarDays, Check, ChevronDown, Crown, LayoutGrid, Map as MapIcon, MapPin, Search, Ticket, Tv, Users, Utensils, Volume2, X } from "lucide-react";
import { DISCOVERY_CITIES, formatEventDate, type DiscoveryEvent } from "@/lib/fancircle/eventDiscovery";
import { DISCOVER_CATEGORIES, SAMPLE_FROM_PRICE, circlesNear, featuredNear, localDay, restaurantPartyCount, sectionShown, ticketGames, upcomingEvents, watchPartiesNear, type DiscoverCategory, type WatchPartyCard } from "@/lib/fancircle/discoverHome";
import { NO_INTERESTS, feedLeagues, useFanInterests } from "@/lib/fancircle/fanInterests";
import { SAMPLE_RESTAURANTS, WATCH_PARTIES } from "@/lib/fancircle/watchParties";
import { TEAM_PROFILES, teamById, type TeamProfile } from "@/lib/fancircle/teamCatalog";
import { gameForTeam, type ScoreGame } from "@/lib/fancircle/scores";
import { gameTimeET, matchupTitle } from "@/lib/fancircle/tickets";
import { useFanCirclePreview } from "./PreviewContext";
import { DiscoveryEventDestination } from "./ReferenceEventCard";
import { EventDiscoveryExperience } from "./EventDiscovery";
import { useScores } from "./TeamLiveGame";

export type DiscoverView = "map" | "calendar";
type Props = { view?: DiscoverView | undefined; category?: DiscoverCategory; onView?: (view?: DiscoverView) => void; onCategory?: (category: DiscoverCategory) => void };

const CATEGORY_ICON: Record<DiscoverCategory, typeof Tv> = { All: LayoutGrid, "Watch Parties": Tv, "Restaurants & Bars": Utensils, Circles: Users, Events: CalendarDays, Tickets: Ticket };
const logoFor = (event: DiscoveryEvent) => WATCH_PARTIES.find(p => p.id === event.id)?.logo ?? TEAM_PROFILES.find(t => event.teams.includes(t.name))?.logo;
const when = (event: DiscoveryEvent) => `${formatEventDate(event.date)}${event.time ? ` · ${event.time}` : ""}`;

function Section({ lead, bold, away, label, children }: { lead: string; bold?: string; away?: string | undefined; label: string; children: ReactNode }) {
  return <section className="fc-disc-section" aria-label={label}>
    <div className="fc-disc-title"><h2>{lead}{bold && <> <b>{bold}</b></>}</h2>{away && <small>{away}</small>}</div>
    {children}
  </section>;
}

function FeatureCard({ event }: { event: DiscoveryEvent }) {
  const logo = logoFor(event), premium = event.kind === "premium";
  return <DiscoveryEventDestination event={event} className="fc-disc-feature">
    <img className="fc-disc-feature-photo" src={event.image} alt="" loading="lazy" />
    <span className="fc-disc-pill">{premium ? <><Crown size={11} aria-hidden="true" />Players Circle</> : <>Sample · {event.category}</>}</span>
    {logo && <span className="fc-disc-feature-logo"><img src={logo} alt="" loading="lazy" /></span>}
    <div className="fc-disc-feature-plate">
      <h3>{event.title}</h3>
      <p><MapPin size={12} aria-hidden="true" />{event.city}<i aria-hidden="true">·</i>{when(event)}</p>
      <span className="fc-disc-cta">{premium ? "Unlock" : event.isWatchParty ? "Join Watch Party" : "View Event"}<ArrowRight size={14} aria-hidden="true" /></span>
    </div>
  </DiscoveryEventDestination>;
}

function WatchCard({ card, games, going }: { card: WatchPartyCard; games: ScoreGame[] | null; going: boolean }) {
  const { party, event } = card;
  const found = games ? gameForTeam(games, party.team) : undefined;
  // A matchup is shown only when the scores feed has this team playing on the party's own day.
  const game = found?.date && event.date === localDay(new Date(found.date)) ? found : undefined;
  const rival = game ? (game.home.name.toLowerCase() === party.team.toLowerCase() ? game.away : game.home) : undefined;
  const left = Math.max(0, party.reserved - party.rsvps);
  return <Link to="/watch-parties/$id" params={{ id: party.id }} className="fc-disc-watch">
    <div className="fc-disc-watch-teams"><img src={party.logo} alt="" loading="lazy" /><em>vs</em>{rival?.logo ? <img src={rival.logo} alt="" loading="lazy" /> : <span aria-hidden="true">?</span>}</div>
    <small className="fc-disc-watch-match">{game ? matchupTitle(game) : `${party.team} · opponent to be announced`}</small>
    <h3>{party.title}</h3>
    <p><MapPin size={11} aria-hidden="true" />{party.venue}</p>
    <p><CalendarDays size={11} aria-hidden="true" />{when(event)}</p>
    <div className="fc-disc-seats"><span><b>{party.rsvps}</b>going</span><span><b>{left}</b>left</span><i>Sample</i></div>
    <span className="fc-disc-cta is-red">{going ? <><Check size={14} aria-hidden="true" />You're going</> : "Join Watch Party"}</span>
  </Link>;
}

function VenueCard({ venue, city, onParties }: { venue: typeof SAMPLE_RESTAURANTS[number]; city: string; onParties: () => void }) {
  const parties = restaurantPartyCount(city);
  return <article className="fc-disc-venue">
    <div className="fc-disc-venue-photo"><img src={venue.image} alt="" loading="lazy" /><span className="fc-disc-pill">Sample venue</span></div>
    <div className="fc-disc-venue-body">
      <h3>{venue.name}</h3>
      <p>{venue.detail.replace(/\s*·\s*Sample$/, "")}</p>
      <ul><li><Volume2 size={11} aria-hidden="true" />Game audio not confirmed yet</li><li><Tv size={11} aria-hidden="true" />{parties ? `${parties} sample watch ${parties === 1 ? "party" : "parties"} in ${city}` : `No watch parties in ${city} yet`}</li></ul>
      <div className="fc-disc-venue-actions"><button type="button" onClick={onParties}>Watch parties</button><Link to="/watch-parties/new">Request booking</Link></div>
    </div>
  </article>;
}

function CircleCard({ team, joined }: { team: TeamProfile; joined: boolean }) {
  return <Link to="/circles/$id" params={{ id: `fan-circle-${team.id}` }} className="fc-disc-circle" aria-label={`${team.name} Fan Circle, ${team.place}`}>
    <span className="fc-disc-circle-logo"><img src={team.logo} alt="" loading="lazy" /></span>
    <strong>{team.name}</strong>
    <small><MapPin size={10} aria-hidden="true" />{team.place}</small>
    <span className={`fc-disc-cta${joined ? "" : " is-red"}`}>{joined ? <><Check size={13} aria-hidden="true" />Joined</> : "Join"}</span>
  </Link>;
}

function EventRow({ event }: { event: DiscoveryEvent }) {
  const date = event.date ? new Date(`${event.date}T12:00:00Z`) : null;
  return <DiscoveryEventDestination event={event} className="fc-disc-event">
    <span className="fc-disc-event-date">{date ? <><b>{date.getUTCDate()}</b>{new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(date)}</> : <b>—</b>}</span>
    <span className="fc-disc-event-copy"><small>Sample · {event.category}</small><strong>{event.title}</strong><em><MapPin size={10} aria-hidden="true" />{event.city}{event.time ? ` · ${event.time}` : ""}</em></span>
    <img src={event.image} alt="" loading="lazy" />
  </DiscoveryEventDestination>;
}

function DiscoverBrowse({ category = "All", onView, onCategory }: Props) {
  const p = useFanCirclePreview();
  const interests = useFanInterests() ?? NO_INTERESTS;
  const games = useScores();
  const [query, setQuery] = useState("");
  const [today, setToday] = useState("");
  useEffect(() => { setToday(localDay(new Date())); }, []);
  const city = p.watchPartyCity;
  const cities = useMemo(() => DISCOVERY_CITIES.includes(city) ? DISCOVERY_CITIES : [city, ...DISCOVERY_CITIES], [city]);
  const teamNames = useMemo(() => [...new Set([...p.followedTeams.flatMap(id => teamById(id)?.name ?? []), ...p.profile.teams])], [p.followedTeams, p.profile.teams]);
  const input = useMemo(() => ({ city, query, today, teamNames, interests }), [city, query, today, teamNames, interests]);
  const featured = useMemo(() => featuredNear(input), [input]);
  const watch = useMemo(() => watchPartiesNear(input), [input]);
  const events = useMemo(() => upcomingEvents(input), [input]);
  const circles = useMemo(() => circlesNear(input), [input]);
  const tickets = useMemo(() => games ? ticketGames(games, city, teamNames, feedLeagues(interests).mine, query) : null, [games, city, teamNames, interests, query]);
  const venues = SAMPLE_RESTAURANTS.filter(v => !query.trim() || `${v.name} ${v.detail} restaurant bar`.toLowerCase().includes(query.trim().toLowerCase()));
  const away = (local: boolean) => local ? undefined : `Nothing in ${city} yet · showing other cities`;
  const show = {
    featured: sectionShown("featured", category) && featured.items.length > 0,
    watch: sectionShown("watch", category) && watch.items.length > 0,
    restaurants: sectionShown("restaurants", category) && venues.length > 0,
    circles: sectionShown("circles", category) && circles.items.length > 0,
    events: sectionShown("events", category) && events.items.length > 0,
    tickets: sectionShown("tickets", category) && (!query.trim() || !!tickets?.length),
  };
  const nothing = !Object.values(show).some(Boolean);

  return <section className="fc-disc">
    <header className="fc-disc-head">
      <h1>Discover</h1>
      <p>Your city. Your teams. Your people.</p>
      <label className="fc-disc-city"><MapPin size={13} aria-hidden="true" /><strong>{city}</strong><span>Change</span><ChevronDown size={12} aria-hidden="true" />
        <select aria-label="Change your city" value={city} onChange={e => p.setWatchPartyCity(e.target.value)}>{cities.map(c => <option key={c}>{c}</option>)}</select></label>
    </header>

    <div className="fc-disc-search"><Search size={18} aria-hidden="true" /><input type="search" aria-label="Search Discover" placeholder="Find your next experience" value={query} onChange={e => setQuery(e.target.value)} />{query && <button type="button" aria-label="Clear search" onClick={() => setQuery("")}><X size={14} /></button>}</div>
    <div className="fc-disc-views">
      <button type="button" onClick={() => onView?.("map")}><span><MapIcon size={17} aria-hidden="true" /></span>Explore Map</button>
      <button type="button" onClick={() => onView?.("calendar")}><span><CalendarDays size={17} aria-hidden="true" /></span>Event Calendar</button>
    </div>
    <div className="fc-disc-cats" role="tablist" aria-label="Discover categories">{DISCOVER_CATEGORIES.map(name => { const Icon = CATEGORY_ICON[name]; return <button key={name} type="button" role="tab" aria-selected={category === name} className={category === name ? "is-on" : ""} onClick={() => onCategory?.(name)}><Icon size={14} aria-hidden="true" />{name}</button>; })}</div>

    {show.featured && <Section lead="Featured" bold={featured.local ? "Near You" : undefined} away={away(featured.local)} label="Featured near you">
      <div className="fc-disc-rail is-snap">{featured.items.map(event => <FeatureCard key={event.id} event={event} />)}</div>
    </Section>}
    {show.watch && <Section lead="Watch Parties" bold={watch.local ? "Near You" : undefined} away={away(watch.local)} label="Watch parties near you">
      <div className="fc-disc-rail">{watch.items.map(card => <WatchCard key={card.party.id} card={card} games={games} going={p.eventRsvps[card.party.id] === "going"} />)}</div>
    </Section>}
    {show.restaurants && <Section lead="Restaurants &" bold="Sports Bars" label="Restaurants and sports bars">
      <div className="fc-disc-rail">{venues.map(venue => <VenueCard key={venue.name} venue={venue} city={city} onParties={() => onCategory?.("Watch Parties")} />)}</div>
    </Section>}
    {show.circles && <Section lead="Circles" bold={circles.local ? "Near You" : undefined} away={circles.local ? undefined : `No team circles in ${city} yet · showing others`} label="Circles near you">
      <div className="fc-disc-rail">{circles.items.map(team => <CircleCard key={team.id} team={team} joined={p.joined.includes(`fan-circle-${team.id}`)} />)}</div>
    </Section>}
    {show.events && <Section lead="Upcoming" bold="Events" away={away(events.local)} label="Upcoming events">
      <div className="fc-disc-events">{events.items.map(event => <EventRow key={event.id} event={event} />)}</div>
    </Section>}
    {show.tickets && <Section lead="Game" bold="Tickets" label="Game tickets">
      {tickets?.length ? <div className="fc-disc-rail">{tickets.map(({ game, venue, local }) => <Link key={game.id} to="/tickets/$league/$id" params={{ league: game.league, id: game.eventId }} search={{}} className="fc-disc-ticket">
        <div className="fc-disc-ticket-teams">{game.home.logo && <img src={game.home.logo} alt="" loading="lazy" />}<em>vs</em>{game.away.logo && <img src={game.away.logo} alt="" loading="lazy" />}</div>
        <small>{game.league}{local ? ` · In ${city}` : ""}</small>
        <h3>{matchupTitle(game)}</h3>
        {venue && <p><MapPin size={11} aria-hidden="true" />{venue}</p>}
        <p><CalendarDays size={11} aria-hidden="true" />{gameTimeET(game.date)}</p>
        <div className="fc-disc-ticket-foot"><span><i>Sample price</i>From ${SAMPLE_FROM_PRICE}</span><span className="fc-disc-cta is-red">Get Tickets</span></div>
      </Link>)}</div> : <p className="fc-disc-quiet">{tickets ? "No upcoming games in the scores feed right now." : "Loading games…"}</p>}
    </Section>}

    {nothing && <div className="fc-disc-none"><Search size={22} aria-hidden="true" /><h2>Nothing matches yet</h2><p>Try another search, category or city.</p></div>}
    <Link to="/watch-parties/new" className="fc-disc-host"><span><Tv size={16} aria-hidden="true" /></span><strong>Host a watch party</strong><ArrowRight size={15} aria-hidden="true" /></Link>
    <p className="fc-disc-foot">Cards marked Sample are illustrations, not live events, venues, attendance or prices. Games and times come from the live scores feed.</p>
  </section>;
}

export function DiscoverPage(props: Props) {
  const [localView, setLocalView] = useState<DiscoverView | undefined>(undefined);
  const [localCategory, setLocalCategory] = useState<DiscoverCategory>("All");
  const view = props.onView ? props.view : localView, onView = props.onView ?? setLocalView;
  if (view) return <EventDiscoveryExperience view={view === "map" ? "Map" : "Calendar"} onBack={() => onView(undefined)} />;
  return <DiscoverBrowse category={props.onCategory ? props.category ?? "All" : localCategory} onView={onView} onCategory={props.onCategory ?? setLocalCategory} />;
}
