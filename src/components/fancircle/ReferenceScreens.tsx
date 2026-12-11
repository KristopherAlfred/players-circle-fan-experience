import { LiveScores } from "./LiveScores";
import { MyTeamsLive } from "./TeamLiveGame";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { CalendarCheck, CalendarDays, Crown, MapPin, Search, SlidersHorizontal, Users, Utensils, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { COMMUNITY_MEDIA } from "@/lib/playersTvCommunity";
import { DISCOVERY_EVENTS, findDiscoveryEvents } from "@/lib/fancircle/eventDiscovery";
import { ReferenceEventCard } from "./ReferenceEventCard";
import { PersonalizedTeamFeed, TeamRail, TeamRow } from "./TeamProfiles";
import { TEAM_PROFILES, teamById } from "@/lib/fancircle/teamCatalog";
import { useHomeCircle } from "@/lib/fancircle/homeCircle";
import { YourCircleCard } from "./VerifiedCircle";
import { HomeSocialFeed } from "./HomeSocialFeed";
import { useFanCirclePreview } from "./PreviewContext";
export { ReferenceEventCard } from "./ReferenceEventCard";
const shortcuts = [{ title: "My Events", to: "/my-events", icon: CalendarCheck }, { title: "Communities", to: "/circles", icon: Users }, { title: "Restaurants", to: "/watch-parties/new", icon: Utensils }, { title: "Players Circle", to: "/player-circle", icon: Crown }] as const;
export function FanCircleHome() {
  const [query, setQuery] = useState("");
  const p = useFanCirclePreview();
  const home = useHomeCircle(); const homeTeam = home ? teamById(home) : undefined;
  const results = findDiscoveryEvents(query, p.watchPartyCity, "community");
  const watchParties = results.filter(event => event.isWatchParty);
  const localEvents = results.filter(event => !event.isWatchParty);
  return <section className="fc-reference-home">
    <div className="fc-home-cover"><img src={COMMUNITY_MEDIA.arena} alt="Red-lit stadium" /><div className="fc-home-cover-copy"><h1>Find Your People.</h1><p>Discover events, join communities,<br />and experience the game together.</p></div></div>
    <div className="fc-reference-body">
      <MyTeamsLive />
      {!homeTeam && <LiveScores />}
      {!homeTeam && <div className="fc-event-search"><Search size={17} /><input aria-label="Search FanCircle teams, events and restaurants" placeholder="Search teams, events, restaurants…" value={query} onChange={e => setQuery(e.target.value)} /><Link to="/discover" aria-label="Open event filters" className="fc-event-filter"><SlidersHorizontal size={15} /></Link></div>}
      <div className="fc-quick-access">{shortcuts.map(item => <Button variant="outline" asChild key={item.title}><Link to={item.to}><item.icon /><span>{item.title}</span></Link></Button>)}</div>
      {homeTeam ? <YourCircleCard /> : <>
      {query && TEAM_PROFILES.filter(team => `${team.name} ${team.place}`.toLowerCase().includes(query.toLowerCase())).slice(0, 5).map(team => <TeamRow key={team.id} team={team} />)}
      {query && <Button variant="ghost" asChild><Link to="/circles">Find “{query}” in communities<ArrowUpRight size={14} /></Link></Button>}
      <div className="fc-rail-heading"><h2>Watch Parties in {p.watchPartyCity}</h2><Link to="/discover">See all <ArrowUpRight size={12} /></Link></div>
      {!!watchParties.length && <div className="fc-reference-grid">{watchParties.slice(0, 10).map(event => <ReferenceEventCard key={event.id} event={event} />)}</div>}
      {!watchParties.length && <p className="fc-muted fc-local-empty">{query ? `No matching watch-party previews in ${p.watchPartyCity}.` : `No watch-party previews in ${p.watchPartyCity} yet.`}</p>}
      <div className="fc-rail-heading"><h2>Local Events in {p.watchPartyCity}</h2><span>{localEvents.length} preview{localEvents.length === 1 ? "" : "s"}</span></div>
      {!!localEvents.length && <div className="fc-reference-grid">{localEvents.slice(0, 10).map(event => <ReferenceEventCard key={event.id} event={event} />)}</div>}
      {!localEvents.length && <p className="fc-muted fc-local-empty">{query ? `No matching local event previews in ${p.watchPartyCity}.` : `No local event previews in ${p.watchPartyCity} yet.`}</p>}
      <p className="fc-demo-note">Illustrative local previews · selected city only · availability not confirmed</p>
      <PersonalizedTeamFeed /><TeamRail />
      </>}
      <Button variant="outline" asChild className="fc-host-link"><Link to="/watch-parties/new"><Users size={18} />Host a watch party<ArrowUpRight size={15} /></Link></Button>
      <HomeSocialFeed />
    </div>
  </section>;
}
export function UnifiedDiscover() {
  const [filter, setFilter] = useState("All"); const [query, setQuery] = useState(""); const [search, setSearch] = useState(false);
  const results = DISCOVERY_EVENTS.filter(event => (filter === "All" || (filter === "Watch Parties" && event.kind === "community") || (filter === "Players Circle" && event.kind === "premium") || (filter === "Team Events" && event.kind === "community")) && `${event.title} ${event.city}`.toLowerCase().includes(query.toLowerCase()));
  const hero = results.find(event => event.kind === "premium") ?? results[0];
  return <section className="fc-reference-body fc-discover-reference"><header className="fc-reference-title"><h1>Discover</h1><Button variant="ghost" size="icon" aria-label="Search Discover" onClick={() => setSearch(!search)}><SlidersHorizontal size={19} /></Button></header>{search && <div className="fc-event-search"><Search size={16} /><input aria-label="Search Discover events" placeholder="Search events or cities" value={query} onChange={e => setQuery(e.target.value)} /></div>}<div className="fc-reference-filters" role="tablist" aria-label="Event categories">{["All", "Watch Parties", "Players Circle", "Team Events"].map(label => <Button variant="outline" key={label} role="tab" aria-selected={label === filter} className={label === filter ? "fc-filter-selected" : ""} onClick={() => setFilter(label)}>{label}</Button>)}</div>{hero && <ReferenceEventCard event={hero} featured />}<TeamRail /><div className="fc-rail-heading"><h2>More Experiences</h2><MapPin size={15} /></div><div className="fc-reference-grid">{results.filter(event => event.id !== hero?.id).map(event => <ReferenceEventCard key={event.id} event={event} />)}</div>{!results.length && <p className="fc-muted">No matching previews.</p>}<p className="fc-demo-note">Design previews · locations shown are not live availability</p><Button variant="outline" asChild className="fc-host-link"><Link to="/watch-parties/new"><CalendarDays size={17} />Host a watch party<ArrowUpRight size={15} /></Link></Button></section>;
}