import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, CalendarDays, ChevronDown, ChevronLeft, Clock, Globe, Map as MapIcon, MapPin, Navigation, Phone, Search, ShieldCheck, SlidersHorizontal, Star, Tag, Tv, Users, Volume2, X } from "lucide-react";
import { DISCOVERY_CITIES, formatEventDate } from "@/lib/fancircle/eventDiscovery";
import { circlesNear, localDay, watchPartiesNear, type WatchPartyCard } from "@/lib/fancircle/discoverHome";
import { NO_INTERESTS, feedLeagues, useFanInterests } from "@/lib/fancircle/fanInterests";
import { useFanLocation } from "@/lib/fancircle/fanLocation";
import { teamById } from "@/lib/fancircle/teamCatalog";
import { gameTimeET, matchupTitle } from "@/lib/fancircle/tickets";
import { findVenues, getVenue } from "@/lib/fancircle/venues.functions";
import { HOST_MEMBERSHIP, REQUEST_LABEL, STANDING_LABEL, compactCount, gameKey, milesBetween, milesLabel, partiesForGame, partySpots, rankVenues, venueStanding, venuesFor, watchGames, VENUE_TABS, type RankedVenue, type Venue, type VenueTab, type WatchFilter } from "@/lib/fancircle/whereToWatch";
import { DISTANCE_CHOICES, PROMO_FILTERS, dealSummary, demoOffers, matchesPromo, offerState, spreadOffers, type DealSummary, type PromoFilter } from "@/lib/fancircle/offers";
import { DealChips, OfferCard, useToday } from "./Deals";
import { DriftRail } from "./DriftRail";
import { DARK_MAP_STYLES, loadGoogleMaps } from "./EventDiscoveryMap";
import { useFanCirclePreview } from "./PreviewContext";
import { useScores } from "./TeamLiveGame";

/** One change to the page's filters; `null` clears cuisine or distance. */
export type Refine = Partial<{ filter: WatchFilter; promo: PromoFilter; cuisine: string | null; miles: number | null }>;
type Props = { view?: "map" | undefined; filter: WatchFilter; promo?: PromoFilter | undefined; cuisine?: string | undefined; miles?: number | undefined; game?: string | undefined; onView: (view?: "map") => void; onRefine: (patch: Refine) => void; onGame: (game?: string) => void; embedded?: { query: string } | undefined };
type Here = { lat: number; lng: number } | null;

function Section({ lead, bold, note, label, children }: { lead: string; bold?: string; note?: string | undefined; label: string; children: ReactNode }) {
  return <section className="fc-disc-section" aria-label={label}><div className="fc-disc-title"><h2>{lead}{bold && <> <b>{bold}</b></>}</h2>{note && <small>{note}</small>}</div>{children}</section>;
}
function VenueFacts({ venue, here }: { venue: Venue; here: Here }) {
  return <p className="fc-w2w-facts">
    {venue.rating !== null && <span><Star size={11} aria-hidden="true" />{venue.rating.toFixed(1)}{venue.ratingCount !== null && <i>({venue.ratingCount.toLocaleString("en-US")})</i>}</span>}
    {here && venue.location && <span><MapPin size={11} aria-hidden="true" />{milesLabel(milesBetween(here, venue.location))}</span>}
    {venue.openNow !== null && <span className={venue.openNow ? "is-open" : ""}><Clock size={11} aria-hidden="true" />{venue.openNow ? "Open now" : "Closed now"}</span>}
  </p>;
}
/** Google's rating as a quiet pill, with how many people rated it. */
function Rating({ venue }: { venue: Venue }) {
  if (venue.rating === null) return <span className="fc-w2w-rate is-none" aria-label="No Google rating yet">New</span>;
  return <span className="fc-w2w-rate" aria-label={`Google rating ${venue.rating.toFixed(1)} out of 5${venue.ratingCount !== null ? ` from ${venue.ratingCount.toLocaleString("en-US")} reviews` : ""}`}><Star size={10} fill="currentColor" aria-hidden="true" /><b>{venue.rating.toFixed(1)}</b>{venue.ratingCount !== null && <i>({compactCount(venue.ratingCount)})</i>}</span>;
}
function Shot({ venue }: { venue: Venue }) {
  return venue.photo ? <img src={venue.photo} alt="" loading="lazy" draggable={false} referrerPolicy="no-referrer" /> : <span className="fc-w2w-initial" aria-hidden="true">{venue.name.trim().charAt(0).toUpperCase()}</span>;
}
const venueMeta = (venue: Venue, here: Here) => [venue.price, venue.kind, here && venue.location ? milesLabel(milesBetween(here, venue.location)) : null].filter(Boolean).join(" • ");
const venueSearch = (game: string | undefined) => game ? { game } : {};
/** A photo-first card in the Top 10 row: the name and facts sit on the picture. */
function TopCard({ item, here, game, deals }: { item: RankedVenue; here: Here; game?: string | undefined; deals?: DealSummary | undefined }) {
  const { venue, rank } = item;
  return <Link to="/where-to-watch/$placeId" params={{ placeId: venue.id }} search={venueSearch(game)} className="fc-w2w-top" aria-label={`Number ${rank}: ${venue.name}`}>
    <span className="fc-w2w-shot"><Shot venue={venue} /><b className="fc-w2w-tag" aria-hidden="true">#{rank}</b><Rating venue={venue} /></span>
    <span className="fc-w2w-info"><strong>{venue.name}</strong><small>{venueMeta(venue, here) || venue.address}</small><DealChips summary={deals} /></span>
  </Link>;
}
/** One place in the full ranking: a full-width picture with its name, facts, opening state and game standing on it. */
function RankRow({ item, here, game, deals }: { item: RankedVenue; here: Here; game?: string | undefined; deals?: DealSummary | undefined }) {
  const { venue, rank } = item, standing = venueStanding(venue.id);
  return <Link to="/where-to-watch/$placeId" params={{ placeId: venue.id }} search={venueSearch(game)} className="fc-w2w-row">
    <span className="fc-w2w-shot"><Shot venue={venue} /><b className="fc-w2w-tag" aria-label={rank ? `Ranked ${rank}` : "Not ranked"}>{rank ? `#${rank}` : "–"}</b><Rating venue={venue} /></span>
    <span className="fc-w2w-info">
      <strong>{venue.name}</strong>
      <small>{venueMeta(venue, here) || venue.address}</small>
      <em>{venue.openNow !== null && <span className={venue.openNow ? "is-open" : ""}>{venue.openNow ? "Open now" : "Closed now"}</span>}<span className={standing === "listed" ? "" : "is-confirmed"}>{standing === "listed" ? "Game not confirmed" : STANDING_LABEL[standing]}</span></em>
      <DealChips summary={deals} />
    </span>
    <span className="fc-w2w-view">View Restaurant<ArrowRight size={12} aria-hidden="true" /></span>
  </Link>;
}
function CrowdCard({ card, going }: { card: WatchPartyCard; going: boolean }) {
  const { party, event } = card;
  return <Link to="/watch-parties/$id" params={{ id: party.id }} className="fc-disc-watch fc-w2w-crowd">
    <div className="fc-w2w-crowd-top"><img src={party.logo} alt="" loading="lazy" /><div><small>{party.team}</small><h3>{party.title}</h3></div></div>
    <p><MapPin size={11} aria-hidden="true" />{party.venue}</p>
    <p><CalendarDays size={11} aria-hidden="true" />{formatEventDate(event.date)}{event.time ? ` · ${event.time}` : ""}</p>
    <div className="fc-w2w-spots"><strong>{partySpots(party.reserved, party.rsvps).label}</strong><i>Sample</i></div>
    <span className="fc-disc-cta is-red">{going ? "You're going" : "Join Watch Party"}</span>
  </Link>;
}

/** Venue and watch-party markers on the dark map: red for restaurants and bars, blue for watch parties. */
type Pin = { id: string; kind: "venue" | "party"; title: string; position: { lat: number; lng: number } };
function WatchMap({ pins, selected, onSelect }: { pins: Pin[]; selected: string | null; onSelect: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null), markers = useRef<google.maps.Marker[]>([]), pick = useRef(onSelect);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  pick.current = onSelect;
  const key = pins.map(p => `${p.id}:${p.position.lat}:${p.position.lng}`).join("|");
  const icon = (pin: Pin, on: boolean): google.maps.Symbol => ({ path: google.maps.SymbolPath.CIRCLE, scale: on ? 11 : 8, fillColor: pin.kind === "venue" ? "#e51e2a" : "#4f8dff", fillOpacity: 1, strokeColor: "#ffffff", strokeOpacity: on ? 1 : .75, strokeWeight: on ? 3 : 1.5 });
  useEffect(() => {
    let active = true; const el = box.current;
    if (!el || !pins.length) { setStatus(pins.length ? "loading" : "error"); return; }
    setStatus("loading");
    void loadGoogleMaps().then(() => {
      if (!active) return;
      const map = new google.maps.Map(el, { center: pins[0]!.position, zoom: 12, clickableIcons: false, disableDefaultUI: true, zoomControl: true, gestureHandling: "greedy", styles: DARK_MAP_STYLES });
      const bounds = new google.maps.LatLngBounds();
      markers.current = pins.map(pin => {
        bounds.extend(pin.position);
        const marker = new google.maps.Marker({ map, position: pin.position, title: pin.title, icon: icon(pin, false) });
        marker.set("fcPin", pin);
        marker.addListener("click", () => { pick.current(pin.id); map.panTo(pin.position); });
        return marker;
      });
      if (pins.length > 1) map.fitBounds(bounds, 40);
      setStatus("ready");
    }).catch(() => { if (active) setStatus("error"); });
    return () => { active = false; markers.current.forEach(m => { google.maps.event.clearInstanceListeners(m); m.setMap(null); }); markers.current = []; };
  }, [key]);
  useEffect(() => { markers.current.forEach(m => { const pin = m.get("fcPin") as Pin; m.setIcon(icon(pin, pin.id === selected)); m.setZIndex(pin.id === selected ? 20 : 10); }); }, [selected, status]);
  return <div className="fc-discovery-map-shell fc-w2w-map">
    <div ref={box} className="fc-discovery-map-canvas" role="region" aria-label="Map of restaurants, bars and watch parties" />
    {status === "loading" && <div className="fc-discovery-map-message"><span className="fc-discovery-map-spinner" /><strong>Opening the map…</strong></div>}
    {status === "error" && <div className="fc-discovery-map-message"><MapPin /><strong>{pins.length ? "Map view is unavailable" : "Nothing to show on the map"}</strong><p>{pins.length ? "Go back to browse the same places as a list." : "Try another filter or city."}</p></div>}
  </div>;
}

export function WhereToWatchPage({ view, filter, promo = "All", cuisine, miles, game, onView, onRefine, onGame, embedded }: Props) {
  const p = useFanCirclePreview();
  const interests = useFanInterests() ?? NO_INTERESTS;
  const scores = useScores();
  const here = useFanLocation();
  const find = useServerFn(findVenues);
  const [ownQuery, setQuery] = useState(""), [search, setSearch] = useState(""), [today, setToday] = useState(""), [showAll, setShowAll] = useState(false), [more, setMore] = useState(false);
  const query = embedded?.query ?? ownQuery;
  useEffect(() => { setToday(localDay(new Date())); }, []);
  useEffect(() => { const t = setTimeout(() => setSearch(query.trim()), 450); return () => clearTimeout(t); }, [query]);
  const city = p.watchPartyCity;
  const cities = useMemo(() => DISCOVERY_CITIES.includes(city) ? DISCOVERY_CITIES : [city, ...DISCOVERY_CITIES], [city]);
  const teamNames = useMemo(() => [...new Set([...p.followedTeams.flatMap(id => teamById(id)?.name ?? []), ...p.profile.teams])], [p.followedTeams, p.profile.teams]);
  const venuesQ = useQuery({ queryKey: ["where-to-watch", city, search], queryFn: () => find({ data: { city, query: search } }), staleTime: 30 * 60_000, retry: false });
  const games = useMemo(() => scores ? watchGames(scores, teamNames, feedLeagues(interests).mine).filter(g => !query.trim() || `${g.home.name} ${g.away.name} ${g.league}`.toLowerCase().includes(query.trim().toLowerCase())) : null, [scores, teamNames, interests, query]);
  const chosen = scores?.find(g => gameKey(g) === game);
  const shownVenues = venuesFor(venuesQ.data?.venues ?? [], filter, chosen ? gameKey(chosen) : null, here);
  const ranked = useMemo(() => rankVenues(venuesQ.data?.venues ?? []), [venuesQ.data]);
  const shownIds = new Set(shownVenues.items.map(v => v.id));
  // Demo deals are worked out per restaurant, so they follow the city the fan picked.
  const offers = useMemo(() => new Map((venuesQ.data?.venues ?? []).map(v => [v.id, demoOffers(v, today)])), [venuesQ.data, today]);
  const summaries = useMemo(() => new Map([...offers].map(([id, list]) => [id, dealSummary(list, today)])), [offers, today]);
  const passes = (v: Venue) => matchesPromo(summaries.get(v.id), promo) && (!cuisine || v.kind === cuisine) && (!miles || !here || (!!v.location && milesBetween(here, v.location) <= miles));
  const listed = (filter === "Near Me" && here ? shownVenues.items.flatMap(v => ranked.find(r => r.venue.id === v.id) ?? []) : ranked.filter(r => shownIds.has(r.venue.id))).filter(r => passes(r.venue));
  const liveOffers = useMemo(() => [...offers.values()].flat().filter(o => offerState(o, today) === "available").sort((a, b) => b.savePercent - a.savePercent), [offers, today]);
  const gameDeals = spreadOffers(liveOffers.filter(o => o.gameDay)).slice(0, 8), exclusives = spreadOffers(liveOffers.filter(o => o.providerId === "fancircle")).slice(0, 8);
  const cuisines = useMemo(() => [...new Set((venuesQ.data?.venues ?? []).flatMap(v => v.kind ?? []))].sort(), [venuesQ.data]);
  const chip: PromoFilter = promo !== "All" ? promo : filter === "Near Me" ? "Near You" : filter === "Watch Parties" ? "Watch Parties" : "All";
  const availability = filter === "Open Now" || filter === "Game Confirmed" ? filter : null;
  const pickChip = (name: PromoFilter) => onRefine(name === "Near You" ? { promo: "All", filter: "Near Me" } : name === "Watch Parties" ? { promo: "All", filter: "Watch Parties" } : { promo: name, filter: availability ?? "For You" });
  const extra = (cuisine ? 1 : 0) + (miles ? 1 : 0) + (availability ? 1 : 0);
  const topTen = listed.filter(r => r.rank !== null).sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0)).slice(0, 10);
  const parties = useMemo(() => watchPartiesNear({ city, query: "", today, teamNames, interests }), [city, today, teamNames, interests]);
  const crowd = partiesForGame(parties.items, chosen);
  const circles = useMemo(() => circlesNear({ city, query: "", teamNames: chosen ? [chosen.home.name, chosen.away.name] : teamNames }, 5), [city, chosen, teamNames]);

  const cityPill = <label className="fc-disc-city"><MapPin size={13} aria-hidden="true" /><strong>{city}</strong><span>Change</span><ChevronDown size={12} aria-hidden="true" />
    <select aria-label="Change your city" value={city} onChange={e => p.setWatchPartyCity(e.target.value)}>{cities.map(c => <option key={c}>{c}</option>)}</select></label>;

  if (view === "map") return <WatchMapView summaries={summaries} venues={venuesQ.data?.venues ?? []} parties={parties.local ? parties.items : []} teamNames={teamNames} here={here} cityPill={cityPill} onBack={() => onView(undefined)} />;

  const venueNote = venuesQ.isPending ? null : !venuesQ.data?.ok ? "Restaurant search isn't available right now. Please try again shortly."
    : shownVenues.confirmedOnly && !shownVenues.items.length ? "No venue has confirmed a game with FanCircle yet."
    : !shownVenues.items.length ? (filter === "Open Now" ? "Nothing here is open right now." : `No places found${search ? ` for “${search}”` : ""} in ${city}.`)
    : !listed.length ? `No places match ${chip === "All" ? "these filters" : `“${chip}”`} in ${city}. Restaurants without deals still show under All.` : null;

  return <section className="fc-disc fc-w2w">
    {!embedded && <header className="fc-disc-head"><h1>Where to Watch</h1><p>Find your game. Find your people.</p>{cityPill}</header>}
    {embedded ? <button type="button" className="fc-dx-inline" onClick={() => onView("map")}><MapIcon size={14} aria-hidden="true" />Venue map</button> : <div className="fc-w2w-searchrow">
      <div className="fc-disc-search"><Search size={18} aria-hidden="true" /><input type="search" aria-label="Search restaurants, bars, teams, games or cities" placeholder="Restaurant, bar, team or game" value={query} onChange={e => setQuery(e.target.value)} />{query && <button type="button" aria-label="Clear search" onClick={() => setQuery("")}><X size={14} /></button>}</div>
      <button type="button" className="fc-w2w-mapbtn" aria-label="Open map" onClick={() => onView("map")}><MapIcon size={19} /></button>
    </div>}

    {games?.length ? <DriftRail label="Upcoming games" className="fc-w2w-games" count={games.length} render={(copy, round) => games.map(g => { const key = gameKey(g), on = key === game; return <button key={`${key}-${round}`} type="button" aria-pressed={on} aria-hidden={copy ? true : undefined} tabIndex={copy ? -1 : undefined} className={`fc-w2w-game${on ? " is-on" : ""}`} onClick={() => onGame(on ? undefined : key)}>
        <span className="fc-w2w-game-logos">{g.home.logo && <img src={g.home.logo} alt="" draggable={false} />}<em>vs</em>{g.away.logo && <img src={g.away.logo} alt="" draggable={false} />}</span>
        <strong>{matchupTitle(g)}</strong><small>{gameTimeET(g.date)}</small>
      </button>; })} />
      : <p className="fc-disc-quiet fc-w2w-games-note">{games ? "No upcoming games in the scores feed right now." : "Loading games…"}</p>}
    <div className="fc-dl-bar">
      <button type="button" className="fc-dl-more" aria-expanded={more} aria-label={`More filters${extra ? `, ${extra} on` : ""}`} onClick={() => setMore(v => !v)}><SlidersHorizontal size={15} aria-hidden="true" />{extra > 0 && <b>{extra}</b>}</button>
      <div className="fc-disc-cats" role="tablist" aria-label="Deal filters">{PROMO_FILTERS.map(name => <button key={name} type="button" role="tab" aria-selected={chip === name} className={chip === name ? "is-on" : ""} onClick={() => pickChip(name)}>{name}</button>)}</div>
    </div>
    {more && <div className="fc-dl-filters">
      <div role="group" aria-label="Cuisine"><small>Cuisine</small><span><button type="button" aria-pressed={!cuisine} onClick={() => onRefine({ cuisine: null })}>Any</button>{cuisines.map(c => <button key={c} type="button" aria-pressed={cuisine === c} onClick={() => onRefine({ cuisine: cuisine === c ? null : c })}>{c}</button>)}</span></div>
      <div role="group" aria-label="Distance"><small>Distance{!here && " · turn on location in Profile to use"}</small><span><button type="button" aria-pressed={!miles} onClick={() => onRefine({ miles: null })}>Any</button>{DISTANCE_CHOICES.map(m => <button key={m} type="button" disabled={!here} aria-pressed={miles === m} onClick={() => onRefine({ miles: miles === m ? null : m })}>Within {m} mi</button>)}</span></div>
      <div role="group" aria-label="Availability"><small>Availability</small><span><button type="button" aria-pressed={!availability} onClick={() => onRefine({ filter: "For You" })}>Any</button>{(["Open Now", "Game Confirmed"] as const).map(a => <button key={a} type="button" aria-pressed={availability === a} onClick={() => onRefine({ filter: availability === a ? "For You" : a })}>{a}</button>)}</span></div>
    </div>}
    {filter === "Near Me" && !here && <p className="fc-w2w-hint">Turn on location in <Link to="/profile">Profile</Link> to sort by distance. It stays private to you.</p>}

    {filter !== "Watch Parties" && <>
      {filter !== "Game Confirmed" && <Section lead="Game Day" bold="Deals" label="Featured game day deals" note={gameDeals.length ? "Demo offers · no restaurant has agreed to these yet" : undefined}>
        {venuesQ.isPending || !today ? <div className="fc-disc-rail" aria-hidden="true">{[0, 1, 2].map(i => <span key={i} className="fc-w2w-skeleton fc-dl-skeleton" />)}</div>
          : gameDeals.length ? <div className="fc-disc-rail">{gameDeals.map(o => <OfferCard key={o.id} offer={o} today={today} compact />)}</div>
          : <p className="fc-disc-quiet">No game day deals in {city} right now.</p>}
      </Section>}
      <Section lead={chosen ? "Places for" : "Top 10"} bold={chosen ? matchupTitle(chosen) : `in ${city}`} label="Top ranked restaurants and bars" note={!topTen.length ? undefined : chosen && !shownVenues.confirmed ? "No place has confirmed this game yet · ask one by hosting a watch party" : "Ranked by Google rating and number of reviews"}>
        {venuesQ.isPending ? <div className="fc-disc-rail" aria-hidden="true">{[0, 1, 2].map(i => <span key={i} className="fc-w2w-skeleton" />)}</div>
          : venueNote ? <p className="fc-disc-quiet">{venueNote}</p>
          : topTen.length ? <div className="fc-disc-rail fc-w2w-toprail">{topTen.map(item => <TopCard key={item.venue.id} item={item} here={here} game={chosen ? game : undefined} deals={summaries.get(item.venue.id)} />)}</div>
          : <p className="fc-disc-quiet">Google has no ratings for these places yet.</p>}
      </Section>
      {!venuesQ.isPending && !venueNote && !!listed.length && <Section lead="The" bold="Rankings" label="Full restaurant ranking" note={filter === "Near Me" && here ? "Nearest first · rank and score from Google ratings" : "A venue shows a game only once it confirms it with FanCircle"}>
        <div className="fc-w2w-rows">{(showAll ? listed : listed.slice(0, 5)).map(item => <RankRow key={item.venue.id} item={item} here={here} game={chosen ? game : undefined} deals={summaries.get(item.venue.id)} />)}</div>
        {listed.length > 5 && <button type="button" className="fc-w2w-more" aria-expanded={showAll} onClick={() => setShowAll(v => !v)}>{showAll ? "Show fewer" : `Show all ${listed.length}`}</button>}
      </Section>}
      {!!exclusives.length && filter !== "Game Confirmed" && <Section lead="FanCircle" bold="Exclusives" label="Exclusive FanCircle offers" note="Demo coupons you can activate to try the wallet">
        <div className="fc-disc-rail">{exclusives.map(o => <OfferCard key={o.id} offer={o} today={today} compact />)}</div>
      </Section>}
    </>}

    <Section lead="Find" bold="Your Crowd" label="Find your crowd" note={!crowd.length ? undefined : parties.local ? "Sample watch parties · not live attendance" : `No watch parties in ${city} yet · showing other cities · samples`}>
      {crowd.length ? <div className="fc-disc-rail">{crowd.map(card => <CrowdCard key={card.party.id} card={card} going={p.eventRsvps[card.party.id] === "going"} />)}</div>
        : <p className="fc-disc-quiet">{chosen ? `No watch party for ${matchupTitle(chosen)} yet.` : "No watch parties yet."} Be the first to plan one below.</p>}
      <p className="fc-w2w-hint"><Users size={12} aria-hidden="true" />Fan names and check-ins appear only when fans choose to share them. None are shared yet.</p>
    </Section>

    <section className="fc-disc-section fc-w2w-solo" aria-label="Going solo">
      <h2>Going <b>Solo?</b></h2>
      <p>You don't need a group. Pick a game above and find where fans of your team are gathering.</p>
      <div className="fc-w2w-solo-game">{chosen ? <><Tv size={14} aria-hidden="true" /><strong>{matchupTitle(chosen)}</strong><small>{gameTimeET(chosen.date)}</small></> : <><Tv size={14} aria-hidden="true" /><strong>No game picked yet</strong></>}</div>
      {!!crowd.length && <ul>{crowd.slice(0, 3).map(({ party }) => <li key={party.id}><Link to="/watch-parties/$id" params={{ id: party.id }}><img src={party.logo} alt="" loading="lazy" /><span><strong>{party.title}</strong><small>Public watch party · sample</small></span><ArrowRight size={14} aria-hidden="true" /></Link></li>)}</ul>}
      {!!circles.items.length && <><h3>Local fan circles</h3><div className="fc-w2w-solo-circles">{circles.items.map(team => <Link key={team.id} to="/circles/$id" params={{ id: `fan-circle-${team.id}` }}><img src={team.logo} alt="" loading="lazy" />{team.name}</Link>)}</div></>}
      <button type="button" className="fc-w2w-off" disabled><MapPin size={14} aria-hidden="true" />Check in · not available yet</button>
    </section>

    <section className="fc-disc-section fc-w2w-host" aria-label="Host a watch party">
      <small>Host a watch party</small>
      <h2>Bring Your Circle <b>Together</b></h2>
      <p>Pick your game and a venue, ask for seats and game sound, agree the venue's terms, then publish and invite fans.</p>
      {p.booking.status !== "draft" && <span className="fc-disc-pill">Your request · {REQUEST_LABEL[p.booking.status]}</span>}
      <Link to="/watch-parties/new" className="fc-disc-cta is-red">{p.booking.status === "draft" ? "Plan a Watch Party" : "Open your request"}<ArrowRight size={14} aria-hidden="true" /></Link>
      <em>Host membership · proposed ${HOST_MEMBERSHIP.price} a {HOST_MEMBERSHIP.period} · not active, nothing is charged</em>
    </section>
    <p className="fc-disc-foot">Restaurants, ratings, prices and hours come from Google; the ranking weighs each rating by its number of reviews. Games and times come from the live scores feed. Watch parties marked Sample are illustrations, not live attendance or reservations. Deals marked Demo are examples only: no restaurant or provider has agreed to them and nothing can be bought.</p>
  </section>;
}

function WatchMapView({ venues, summaries, parties, teamNames, here, cityPill, onBack }: { venues: Venue[]; summaries: Map<string, DealSummary>; parties: WatchPartyCard[]; teamNames: string[]; here: Here; cityPill: ReactNode; onBack: () => void }) {
  const [show, setShow] = useState<"all" | "venues" | "confirmed" | "parties" | "teams">("all");
  const [selected, setSelected] = useState<string | null>(null);
  const pins = useMemo<Pin[]>(() => {
    const venuePins: Pin[] = venues.filter(v => v.location && (show !== "confirmed" || venueStanding(v.id) !== "listed")).map(v => ({ id: `v:${v.id}`, kind: "venue", title: v.name, position: v.location! }));
    const partyPins: Pin[] = parties.filter(c => c.event.location && (show !== "teams" || teamNames.includes(c.party.team))).map(c => ({ id: `p:${c.party.id}`, kind: "party", title: `${c.party.title} · sample location`, position: c.event.location! }));
    return show === "venues" || show === "confirmed" ? venuePins : show === "parties" || show === "teams" ? partyPins : [...venuePins, ...partyPins];
  }, [venues, parties, show, teamNames]);
  const venue = venues.find(v => `v:${v.id}` === selected), party = parties.find(c => `p:${c.party.id}` === selected);
  const options = [["all", "Everything"], ["venues", "Restaurants & bars"], ["confirmed", "Confirmed games"], ["parties", "Watch parties"], ["teams", "My teams"]] as const;
  return <section className="fc-disc fc-w2w">
    <header className="fc-disc-subhead"><button type="button" aria-label="Back to Where to Watch" onClick={onBack}><ChevronLeft size={18} /></button><div><p>WHERE TO WATCH</p><h1>Map</h1></div></header>
    {cityPill}
    <div className="fc-disc-cats" role="tablist" aria-label="Map filters">{options.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={show === id} className={show === id ? "is-on" : ""} onClick={() => { setShow(id); setSelected(null); }}>{label}</button>)}</div>
    <div className="fc-w2w-mapwrap">
      <WatchMap pins={pins} selected={selected} onSelect={setSelected} />
      {venue && <Link to="/where-to-watch/$placeId" params={{ placeId: venue.id }} className="fc-w2w-preview">{venue.photo && <img src={venue.photo} alt="" referrerPolicy="no-referrer" />}<span><strong>{venue.name}</strong><VenueFacts venue={venue} here={here} /><small>{STANDING_LABEL[venueStanding(venue.id)]}</small><DealChips summary={summaries.get(venue.id)} /></span><em>View Venue<ArrowRight size={13} aria-hidden="true" /></em></Link>}
      {party && <Link to="/watch-parties/$id" params={{ id: party.party.id }} className="fc-w2w-preview"><img src={party.party.image} alt="" /><span><strong>{party.party.title}</strong><small>Sample watch party · city-level position</small></span><em>Open<ArrowRight size={13} aria-hidden="true" /></em></Link>}
    </div>
    <p className="fc-w2w-legend"><i className="is-red" />Restaurants &amp; bars<i className="is-blue" />Watch parties (sample, city-level)</p>
    {show === "confirmed" && !pins.length && <p className="fc-disc-quiet">No venue has confirmed a game with FanCircle yet.</p>}
  </section>;
}

export function VenueProfilePage({ id, game, tab, onTab }: { id: string; game?: string | undefined; tab: VenueTab; onTab: (tab: VenueTab) => void }) {
  const p = useFanCirclePreview();
  const here = useFanLocation();
  const today = useToday();
  const load = useServerFn(getVenue);
  const q = useQuery({ queryKey: ["where-to-watch-venue", id], queryFn: () => load({ data: { id } }), staleTime: 60 * 60_000, retry: false });
  if (q.isPending) return <section className="fc-disc fc-w2w"><p className="fc-disc-quiet">Loading venue…</p></section>;
  if (!q.data?.ok) return <section className="fc-disc fc-w2w"><div className="fc-disc-none"><MapPin size={22} aria-hidden="true" /><h2>Venue unavailable</h2><p>We couldn't load this place right now.</p><Link to="/where-to-watch" className="fc-disc-cta">Back to Where to Watch</Link></div></section>;
  const venue = q.data.venue, standing = venueStanding(venue.id);
  const directions = venue.location ? `https://www.google.com/maps/dir/?api=1&destination=${venue.location.lat},${venue.location.lng}&destination_place_id=${venue.id}` : venue.mapsUrl;
  const rank = { available: 0, sold_out: 1, expired: 2 } as const;
  const offers = demoOffers(venue, today).sort((a, b) => rank[offerState(a, today)] - rank[offerState(b, today)]);
  const summary = dealSummary(offers, today), usable = offers.filter(o => offerState(o, today) === "available");
  const dealsNote = <p className="fc-dl-demo"><Tag size={13} aria-hidden="true" />Demo offers. {venue.name} has not agreed to any promotion with FanCircle, and nothing can be bought.</p>;
  return <section className="fc-disc fc-w2w fc-w2w-profile fc-dl">
    <div className="fc-w2w-hero">{venue.photo ? <img src={venue.photo} alt="" referrerPolicy="no-referrer" /> : <span className="fc-w2w-nophoto" aria-hidden="true"><Tv size={40} /></span>}
      <span className={`fc-disc-pill${standing === "listed" ? "" : " is-confirmed"}`}>{standing !== "listed" && <ShieldCheck size={11} aria-hidden="true" />}{STANDING_LABEL[standing]}</span>
      <div className="fc-w2w-hero-plate">{(venue.kind || venue.price) && <small>{[venue.price, venue.kind].filter(Boolean).join(" | ")}</small>}<h1>{venue.name}</h1><VenueFacts venue={venue} here={here} /><p><MapPin size={12} aria-hidden="true" />{venue.address}</p><DealChips summary={summary} /></div>
    </div>
    <div className="fc-disc-cats" role="tablist" aria-label="Restaurant sections">{VENUE_TABS.map(([key, label]) => <button key={key} type="button" role="tab" aria-selected={tab === key} className={tab === key ? "is-on" : ""} onClick={() => onTab(key)}>{label}{key === "deals" && summary.count > 0 && <b>{summary.count}</b>}</button>)}</div>
    {tab === "overview" && <>
      <div className="fc-w2w-actions">
        <Link to="/watch-parties/new" search={game ? { place: venue.name, game } : { place: venue.name }} className="fc-disc-cta is-red">Host a Watch Party</Link>
        <Link to="/watch-parties/new" search={game ? { mode: "table", place: venue.name, game } : { mode: "table", place: venue.name }} className="fc-disc-cta">Book a Table</Link>
        {directions && <a className="fc-disc-cta" href={directions} target="_blank" rel="noopener noreferrer"><Navigation size={14} aria-hidden="true" />Get Directions</a>}
      </div>
      <Section lead="Deals &" bold="Coupons" label="Deals at this restaurant" note={usable.length ? "Demo offers" : undefined}>
        {!today ? <div className="fc-dl-loading" role="status"><span /><span /><p>Loading deals…</p></div>
          : usable.length ? <><div className="fc-dl-list">{usable.slice(0, 2).map(o => <OfferCard key={o.id} offer={o} today={today} />)}</div>{offers.length > 2 && <button type="button" className="fc-w2w-more" onClick={() => onTab("deals")}>See all {offers.length} deals</button>}</>
          : <p className="fc-disc-quiet">No deals at {venue.name} right now.</p>}
      </Section>
      <div className="fc-w2w-panel"><h2><ShieldCheck size={15} aria-hidden="true" />About this listing</h2><p>{STANDING_LABEL[standing]}. Place details, rating and hours come from Google.</p></div>
    </>}
    {tab === "games" && <div className="fc-w2w-panel"><h2><Tv size={15} aria-hidden="true" />Games &amp; broadcasts</h2><p>This venue hasn't confirmed any game with FanCircle yet. Being a sports bar doesn't mean a game will be on.</p><p><Volume2 size={12} aria-hidden="true" />Game audio: not confirmed</p></div>}
    {tab === "parties" && <>
      <div className="fc-w2w-panel"><h2><Users size={15} aria-hidden="true" />Watch parties &amp; fans</h2><p>No watch party is planned here yet, and no fans have shared a check-in.</p><p>Table reservations through FanCircle aren't connected. Use the venue's website or phone.</p><p><Tag size={12} aria-hidden="true" />A restaurant can give a watch party's guests their own offer. Hosting, RSVPs and coupons stay separate.</p></div>
      <div className="fc-w2w-actions"><Link to="/watch-parties/new" search={game ? { place: venue.name, game } : { place: venue.name }} className="fc-disc-cta is-red">Host a Watch Party</Link></div>
    </>}
    {tab === "deals" && <>
      {dealsNote}
      {!today ? <div className="fc-dl-loading" role="status"><span /><span /><span /><p>Loading deals…</p></div>
        : offers.length ? <div className="fc-dl-list">{offers.map(o => <OfferCard key={o.id} offer={o} today={today} />)}</div>
        : <div className="fc-disc-none"><Tag size={22} aria-hidden="true" /><h2>No deals here yet</h2><p>{venue.name} has no offers right now. It still shows in Where to Watch as usual.</p></div>}
      {p.wallet.length > 0 && <Link to="/my-deals" className="fc-disc-cta fc-dl-find">Open My Deals &amp; Rewards<ArrowRight size={14} aria-hidden="true" /></Link>}
    </>}
    {tab === "info" && <>
      <div className="fc-w2w-panel"><h2><MapPin size={15} aria-hidden="true" />Location</h2><p>{venue.address}</p></div>
      <div className="fc-w2w-actions">
        {directions && <a className="fc-disc-cta" href={directions} target="_blank" rel="noopener noreferrer"><Navigation size={14} aria-hidden="true" />Get Directions</a>}
        {venue.phone && <a className="fc-disc-cta" href={`tel:${venue.phone.replace(/[^\d+]/g, "")}`}><Phone size={14} aria-hidden="true" />{venue.phone}</a>}
        {venue.website && <a className="fc-disc-cta" href={venue.website} target="_blank" rel="noopener noreferrer"><Globe size={14} aria-hidden="true" />Website</a>}
        <button type="button" className="fc-w2w-off" disabled><MapPin size={14} aria-hidden="true" />Check in · not available yet</button>
      </div>
      {!!venue.hours.length && <div className="fc-w2w-panel"><h2><Clock size={15} aria-hidden="true" />Hours</h2><ul className="fc-w2w-hours">{venue.hours.map(line => { const [day, ...rest] = line.split(": "); return <li key={line}><span>{day}</span><span>{rest.join(": ")}</span></li>; })}</ul></div>}
      {!!venue.amenities.length && <div className="fc-w2w-panel"><h2>From Google's listing</h2><div className="fc-w2w-tags">{venue.amenities.map(a => <span key={a}>{a}</span>)}</div></div>}
    </>}
    <p className="fc-disc-foot">Place details from Google{venue.photoCredit ? ` · Photo: ${venue.photoCredit}` : ""}. {venue.mapsUrl && <a href={venue.mapsUrl} target="_blank" rel="noopener noreferrer">View on Google Maps</a>}</p>
  </section>;
}
