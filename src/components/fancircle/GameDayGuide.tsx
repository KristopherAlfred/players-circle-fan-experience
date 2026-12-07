import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Bell, BellRing, Check, ChevronRight, Crown, MapPin, Navigation, PartyPopper, Plus, Sparkles, Star, Ticket, Tv, Users, Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";
import { loadGame, SCORE_FEEDS, type ScoreLeague, type ScoreSide } from "@/lib/fancircle/scores";
import { TEAM_PROFILES } from "@/lib/fancircle/teamCatalog";
import { teamWatchParty } from "@/lib/fancircle/teamMedia";
import { gameDayIdeas, PHASE_LABEL, saveIdea, switchAlert, useGamePlan, venueDirections, type GameDayIdea, type GameDayMode, type GameDayPhase } from "@/lib/fancircle/gameDay";

const ICONS: Record<GameDayIdea["kind"], typeof Star> = { tailgate: PartyPopper, special: Utensils, players: Star, party: PartyPopper, meetup: Users, family: Users, "watch-party": Tv, perk: Ticket };
const PHASES: GameDayPhase[] = ["before", "during", "after"];
const teamFor = (side: ScoreSide) => TEAM_PROFILES.find(t => t.name.toLowerCase() === side.name.toLowerCase());

/** Everything happening around one game, for fans going to it and fans watching elsewhere. */
export function GameDayGuide({ league, eventId }: { league: string; eventId: string }) {
  const valid = league in SCORE_FEEDS;
  const [data, setData] = useState<Awaited<ReturnType<typeof loadGame>> | null>(null);
  const [failed, setFailed] = useState(false);
  const [mode, setMode] = useState<GameDayMode>("going");
  const plan = useGamePlan();
  useEffect(() => {
    if (!valid) return;
    let on = true;
    loadGame(league as ScoreLeague, eventId, 0).then(d => { if (on) setData(d); }).catch(() => { if (on) setFailed(true); });
    return () => { on = false; };
  }, [league, eventId, valid]);

  const game = data?.game;
  if (!valid || failed) return <section className="fc-gameday"><p className="fc-muted">This game couldn't be loaded. Try another game from the scores.</p></section>;
  if (!data) return <section className="fc-gameday"><p className="fc-muted">Loading game day…</p></section>;
  if (!game) return <section className="fc-gameday"><p className="fc-muted">Game details are unavailable right now.</p></section>;

  const gameId = `${league}-${eventId}`;
  const saved = plan.saved[gameId] ?? [];
  const alertOn = plan.alerts.includes(gameId);
  const ideas = gameDayIdeas({ league: game.league, state: game.state, home: game.home.name, away: game.away.name, city: data.venue?.city }, mode);
  const directions = venueDirections(data.venue?.name, data.venue?.city);
  const teams = [game.away, game.home].map(teamFor).filter(t => t !== undefined);
  const when = data.date ? new Date(data.date).toLocaleString(undefined, { weekday: "long", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : game.detail;

  return <section className="fc-gameday">
    <div className="fc-gameday-hero">
      {data.venue?.image && <img src={data.venue.image} alt="" />}
      <div>
        <p className="fc-eyebrow">{game.league} · Game day guide</p>
        <h1>{game.away.logo && <img src={game.away.logo} alt="" />}{game.away.abbr} <span>at</span> {game.home.abbr}{game.home.logo && <img src={game.home.logo} alt="" />}</h1>
        <p className="fc-gameday-when">{when}</p>
        {data.venue && <p className="fc-gameday-where"><MapPin size={12} />{data.venue.name}{data.venue.city ? ` · ${data.venue.city}` : ""}</p>}
      </div>
    </div>

    {game.state === "post" ? <>
      <p className="fc-gameday-note">This game is over, so there are no more events to plan for it.</p>
      <Link className="fc-gameday-cta" to="/games/$league/$id" params={{ league, id: eventId }}><Sparkles size={18} /><span><strong>Watch the highlights</strong><small>Relive this game</small></span><ChevronRight size={18} /></Link>
    </> : <>
      <div className="fc-gameday-mode" role="tablist" aria-label="How are you watching?">
        <button type="button" role="tab" aria-selected={mode === "going"} className={mode === "going" ? "is-active" : ""} onClick={() => setMode("going")}><Ticket size={14} />I'm going</button>
        <button type="button" role="tab" aria-selected={mode === "watching"} className={mode === "watching" ? "is-active" : ""} onClick={() => setMode("watching")}><Tv size={14} />Watching with fans</button>
      </div>

      <div className="fc-gameday-quick">
        {mode === "going" && directions && <a href={directions} target="_blank" rel="noopener noreferrer"><Navigation size={15} /><span>Directions<small>{data.venue?.name}</small></span></a>}
        <button type="button" className={alertOn ? "is-on" : ""} aria-pressed={alertOn} onClick={() => switchAlert(gameId)}>{alertOn ? <BellRing size={15} /> : <Bell size={15} />}<span>{alertOn ? "Pop-up alerts on" : "Alert me to pop-ups"}<small>{alertOn ? "Preview · this visit only" : "New events for this game"}</small></span></button>
      </div>

      {saved.length > 0 && <p className="fc-gameday-plan"><Check size={13} />{saved.length} {saved.length === 1 ? "thing" : "things"} in your game plan</p>}

      <div key={mode} className="fc-gameday-list">
        {PHASES.map(phase => { const list = ideas.filter(i => i.phase === phase); if (!list.length) return null; return <div key={phase} className="fc-gameday-phase">
          <h2>{PHASE_LABEL[phase]}</h2>
          {list.map(i => { const Icon = ICONS[i.kind]; const on = saved.includes(i.id); return <article key={i.id} className={`fc-gameday-card${i.premium ? " is-premium" : ""}`}>
            <span className="fc-gameday-icon"><Icon size={17} /></span>
            <div><strong>{i.title}</strong><p>{i.note}</p><small>{i.premium ? "Players Circle · sample listing" : "Sample listing · not confirmed"}</small></div>
            {i.premium
              ? <Link to="/membership" className="fc-gameday-act" aria-label="Unlock Players Circle"><Crown size={14} />Unlock</Link>
              : <button type="button" className={`fc-gameday-act${on ? " is-on" : ""}`} aria-pressed={on} aria-label={`${on ? "Remove from" : "Add to"} game plan: ${i.title}`} onClick={() => saveIdea(gameId, i.id)}>{on ? <Check size={14} /> : <Plus size={14} />}{on ? "Added" : "Add"}</button>}
          </article>; })}
          {phase === "during" && mode === "watching" && teams.map(t => { const party = teamWatchParty(t); return <Link key={t.id} to="/watch-parties/$id" params={{ id: party.id }} className="fc-gameday-party"><img src={party.image} alt="" loading="lazy" /><span><strong>{party.title}</strong><small>{party.city} · sample watch party</small></span><ChevronRight size={16} /></Link>; })}
        </div>; })}
      </div>

      {mode === "watching" && <Button asChild variant="outline" className="fc-gameday-host"><Link to="/watch-parties/new"><Plus size={15} />Host a watch party for this game</Link></Button>}

      {teams.length > 0 && <div className="fc-gameday-phase">
        <h2>Ask the fans who know</h2>
        {teams.map(t => <Link key={t.id} to="/circles/$id" params={{ id: `fan-circle-${t.id}` }} className="fc-gameday-party"><img className="is-logo" src={t.logo} alt="" /><span><strong>{t.name} Fan Circle</strong><small>Local tips, meetups and last-minute plans</small></span><ChevronRight size={16} /></Link>)}
      </div>}

      <p className="fc-gameday-note">Events shown here are samples of what hosts, venues and teams will post for each game. Nothing is booked or confirmed yet.</p>
    </>}
  </section>;
}
