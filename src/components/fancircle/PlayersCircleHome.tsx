import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { CalendarDays, ChevronRight, Crown, Gem, MapPin, Users } from "lucide-react";
import { CircleEventCard } from "@/components/circleEvents/CircleEventCard";
import { COMMUNITY_MEDIA } from "@/lib/playersTvCommunity";
import { athleteEvents, PC_FILTERS, PLAYERS_CIRCLE_ATHLETES, playersCircleEvents, type PlayersCircleAthlete, type PlayersCircleFilter } from "@/lib/fancircle/playersCircleAthletes";
import { onlyHomeCircle } from "@/lib/fancircle/homeCircle";
import { teamById } from "@/lib/fancircle/teamCatalog";
import { ExclusiveEventLink } from "./ExclusiveAccess";
import { useFanCirclePreview } from "./PreviewContext";
import { ShareButton } from "./SocialControls";

const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

function EventCards({ events }: { events: ReturnType<typeof playersCircleEvents> }) {
  return <div className="fc-pcx-events">{events.map(event => <ExclusiveEventLink className="fc-reference-event fc-sponsored-reference" key={event.id} id={event.id} label={`Preview ${event.title}`}><CircleEventCard ev={event} /></ExclusiveEventLink>)}</div>;
}

export function PlayersCircleHome() {
  const [filter, setFilter] = useState<PlayersCircleFilter>("All");
  // Verified fan: only their circle's Players Circle events and the athletes behind them.
  const p = useFanCirclePreview(); const homeTeam = p.home ? teamById(p.home) : undefined;
  const events = onlyHomeCircle(p.home, playersCircleEvents(filter));
  const athletes = PLAYERS_CIRCLE_ATHLETES.filter(a => !p.home || onlyHomeCircle(p.home, athleteEvents(a)).length > 0);
  return <div className="fc-player-circle-page fc-pcx">
    <section className="fc-pcx-hero">
      <img src={COMMUNITY_MEDIA.kyrieCourt} alt="" />
      <div><h1>Players<br />Circle</h1><p>Exclusive access to athletes, events, and experiences.</p></div>
    </section>
    <nav className="fc-pcx-tiles" aria-label="Players Circle sections">
      <Link to="/player-circle/experience" className="is-active"><Crown />Players Circle</Link>
      {!!athletes.length && <button type="button" onClick={() => jump("pc-athletes")}><Users />Athletes</button>}
      <button type="button" onClick={() => { setFilter("All"); jump("pc-events"); }}><CalendarDays />Events</button>
      <Link to="/membership"><Gem />Exclusive</Link>
    </nav>
    <Link to="/membership" className="fc-pcx-member">
      <Crown /><span><strong>Players Circle Membership</strong><small>Unlock athlete events, giveaways, exclusive content, and more.</small></span><ChevronRight />
    </Link>
    {!!athletes.length && <section id="pc-athletes" className="fc-pcx-section">
      <header><h2>Featured Athletes</h2></header>
      <div className="fc-pcx-athletes">{athletes.map(a => <Link key={a.id} to="/player-circle/athletes/$id" params={{ id: a.id }} className="fc-pcx-athlete"><img src={a.photo} alt="" loading="lazy" /><span><strong>{a.name}</strong><small>{a.sport}</small></span></Link>)}</div>
    </section>}
    <section id="pc-events" className="fc-pcx-section">
      <header><h2>{homeTeam ? `${homeTeam.name} Players Circle Events` : "Upcoming Players Circle Events"}</h2></header>
      <div className="fc-pcx-chips" role="tablist" aria-label="Filter Players Circle events">{PC_FILTERS.map(f => <button key={f} type="button" role="tab" aria-selected={filter === f} onClick={() => setFilter(f)}>{f}</button>)}</div>
      <EventCards events={events} />
      {homeTeam && !events.length && <p className="fc-muted">No {homeTeam.name} Players Circle events here yet.</p>}
      <p className="fc-pcx-note">Players Circle previews · events and sponsorships not confirmed</p>
    </section>
    <Link to="/discover" className="fc-pcx-member fc-pcx-map"><MapPin /><span><strong>Players Circle Near You</strong><small>See athlete events on the map and calendar.</small></span><ChevronRight /></Link>
  </div>;
}

export function PlayersCircleAthletePage({ athlete }: { athlete: PlayersCircleAthlete }) {
  const p = useFanCirclePreview();
  const followId = `athlete-${athlete.id}`; const following = p.followed.includes(followId);
  const events = onlyHomeCircle(p.home, athleteEvents(athlete)); const first = athlete.name.split(" ")[0];
  return <div className="fc-player-circle-page fc-pcx fc-pcx-profile">
    <section className="fc-pcx-cover"><img src={athlete.cover} alt="" /></section>
    <div className="fc-pcx-identity">
      <img src={athlete.photo} alt="" />
      <h1>{athlete.name}</h1>
      <p><Crown />Players Circle Athlete · {athlete.sport}</p>
      <ShareButton title={`${athlete.name} · Players Circle`} path={`/player-circle/athletes/${athlete.id}`} />
    </div>
    <div className="fc-pcx-stats"><span><strong>{events.length}</strong>{events.length === 1 ? "Event" : "Events"}</span><span><strong>{events.length}</strong>Exclusive</span></div>
    <button type="button" className="fc-pcx-follow" aria-pressed={following} onClick={() => p.toggleFollow(followId)}>{following ? "Following" : "Follow"}</button>
    <section className="fc-pcx-section">
      <header><h2>Upcoming with {first}</h2></header>
      <EventCards events={events} />
      <p className="fc-pcx-note">Players Circle previews · events and sponsorships not confirmed</p>
    </section>
    <Link to="/membership" className="fc-pcx-member"><Crown /><span><strong>Players Circle Membership</strong><small>Unlock {first}'s events and exclusive content.</small></span><ChevronRight /></Link>
  </div>;
}
