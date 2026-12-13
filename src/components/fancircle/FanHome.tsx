import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { motion, useReducedMotion } from "motion/react";
import { ChevronRight, Layers, MapPin, Martini, Play, Ticket, Users, UsersRound, Utensils, Clapperboard, type LucideIcon } from "lucide-react";
import dak from "@/assets/fancircle/home/dak-prescott-cowboys.jpg.asset.json";
import watchPhoto from "@/assets/fancircle/events/reaction-watch-party.jpg.asset.json";
import barPhoto from "@/assets/fancircle/events/steakhouse-watch-party.jpg.asset.json";
import feedPhoto from "@/assets/fancircle/events/tailgate.jpg.asset.json";
import { loadGame, loadScores, type ScoreGame, type ScoreLeague } from "@/lib/fancircle/scores";
import { loadTeamSchedule, scheduleLeague } from "@/lib/fancircle/teamSchedule";
import { teamById } from "@/lib/fancircle/teamCatalog";
import { feedLeagues, useFanInterests, NO_INTERESTS } from "@/lib/fancircle/fanInterests";
import { gameWhen, liveNowGames, matchupCounts, nextScheduled, nickname, pickNextGame } from "@/lib/fancircle/homeScreen";
import { useFanCirclePreview } from "./PreviewContext";

type Card = { key: string; title: string; lines: [string, string]; text: string; Icon: LucideIcon; image: string; to: "/discover" | "/feed"; focus: string; credit?: string };
// Circular order: the first card opens in the centre, the last sits on its left and the second on its right.
const CARDS: Card[] = [
  { key: "tickets", title: "Game Tickets", lines: ["Game", "Tickets"], text: "Buy tickets, go with your circle, and experience the game together.", Icon: Ticket, image: dak.url, to: "/discover", focus: "50% 0%", credit: "Photo: All-Pro Reels · CC BY-SA 2.0" },
  { key: "restaurants", title: "Restaurants & Bars", lines: ["Restaurants", "& Bars"], text: "Find the best spots showing the game near you.", Icon: Utensils, image: barPhoto.url, to: "/discover", focus: "50% 40%" },
  { key: "feed", title: "Fan Feed", lines: ["Fan", "Feed"], text: "Highlights, reactions and moments from your teams.", Icon: Clapperboard, image: feedPhoto.url, to: "/feed", focus: "50% 40%" },
  { key: "watch", title: "Watch Parties", lines: ["Watch", "Parties"], text: "Join fans near you and watch the game together.", Icon: UsersRound, image: watchPhoto.url, to: "/discover", focus: "50% 35%" },
];
const SPRING = { type: "spring", stiffness: 210, damping: 27, mass: .9 } as const;
const POSES = {
  center: { x: 0, rotateY: 0, width: 184, height: 220, y: 0, opacity: 1, zIndex: 3 },
  left: { x: -142, rotateY: -46, width: 138, height: 198, y: 13, opacity: 1, zIndex: 2 },
  right: { x: 142, rotateY: 46, width: 138, height: 198, y: 13, opacity: 1, zIndex: 2 },
  back: { x: 0, rotateY: 0, width: 108, height: 180, y: 22, opacity: 0, zIndex: 1 },
} as const;
const poseOf = (index: number, active: number) => (["center", "right", "back", "left"] as const)[(index - active + CARDS.length) % CARDS.length] ?? "back";

function GlassCarousel() {
  const [active, setActive] = useState(0);
  const still = useReducedMotion();
  const move = (step: number) => setActive(current => (current + step + CARDS.length) % CARDS.length);
  return <section className="fc-h3d" aria-roledescription="carousel" aria-label="What’s on FanCircle">
    <motion.div className="fc-h3d-stage" onPanEnd={(_, info) => { if (Math.abs(info.offset.x) > 28 && Math.abs(info.offset.x) > Math.abs(info.offset.y)) move(info.offset.x < 0 ? 1 : -1); }}>
      {CARDS.map((card, index) => {
        const pose = poseOf(index, active);
        return <div className="fc-h3d-slot" key={card.key}>
          <motion.div className={`fc-h3d-card is-${pose}`} initial={false} animate={POSES[pose]} transition={still ? { duration: 0 } : SPRING} aria-hidden={pose === "back" ? true : undefined}>
            <div className="fc-h3d-face">
              <img src={card.image} alt="" draggable={false} style={{ objectPosition: card.focus }} loading={index === 0 ? "eager" : "lazy"} fetchPriority={index === 0 ? "high" : "auto"} />
              <div className="fc-h3d-copy"><card.Icon aria-hidden="true" strokeWidth={1.7} /><strong>{card.lines[0]} <br />{card.lines[1]}</strong><p>{card.text}</p></div>
              {card.credit && <small className="fc-h3d-credit">{card.credit}</small>}
              {pose === "center"
                ? <Link className="fc-h3d-hit" to={card.to} aria-label={`Open ${card.title}`} draggable={false} />
                : <button type="button" className="fc-h3d-hit" tabIndex={pose === "back" ? -1 : 0} aria-label={`Show ${card.title}`} onClick={() => setActive(index)} />}
            </div>
            <div className="fc-h3d-reflect" aria-hidden="true"><img src={card.image} alt="" draggable={false} style={{ objectPosition: card.focus }} loading="lazy" /></div>
          </motion.div>
        </div>;
      })}
    </motion.div>
    <div className="fc-h3d-dots">{CARDS.map((card, index) => <button type="button" key={card.key} className={index === active ? "is-active" : ""} aria-label={`Show ${card.title}`} aria-current={index === active ? "true" : undefined} onClick={() => setActive(index)} />)}</div>
  </section>;
}

const LEAGUE_MARK: Partial<Record<ScoreLeague, string>> = { NFL: "nfl", NBA: "nba", NHL: "nhl", WNBA: "wnba", MLB: "mlb", MLS: "mls" };
function LeagueMark({ league }: { league: ScoreLeague }) {
  const [ok, setOk] = useState(true); const slug = LEAGUE_MARK[league];
  return slug && ok ? <img className="fc-hlive-league" src={`https://a.espncdn.com/i/teamlogos/leagues/500/${slug}.png`} alt="" onError={() => setOk(false)} /> : null;
}
function ScoreCard({ game }: { game: ScoreGame }) {
  const live = game.state === "in";
  return <Link className="fc-hlive-card" to="/games/$league/$id" params={{ league: game.league, id: game.eventId }} aria-label={`${game.away.name} at ${game.home.name}`}>
    <div className="fc-hlive-top"><LeagueMark league={game.league} /><b>{game.league}</b><em className={live ? "is-live" : ""}>{live ? `LIVE • ${game.detail}` : game.detail}</em></div>
    {[game.away, game.home].map((side, i) => <div className="fc-hlive-row" key={i}>{side.logo ? <img src={side.logo} alt="" /> : <span />}<strong>{side.abbr}</strong><b>{game.state === "pre" ? "–" : side.score}</b></div>)}
    <span className="fc-hlive-play" aria-hidden="true"><Play /></span>
  </Link>;
}

type Side = { name: string; logo?: string; color?: string };
type NextGame = { league: ScoreLeague; eventId: string; date?: string; home: Side; away: Side; names: string[] };
const hex = (color?: string) => color ? `#${color.replace("#", "")}` : undefined;
function TeamDisc({ side }: { side: Side }) {
  const glow = hex(side.color);
  return <span className="fc-hnext-disc" style={glow ? { ["--fch-team" as string]: glow } : undefined}>{side.logo && <img src={side.logo} alt={side.name} />}</span>;
}

export function FanHome() {
  const p = useFanCirclePreview();
  const interests = useFanInterests() ?? NO_INTERESTS;
  const [games, setGames] = useState<ScoreGame[] | null>(null);
  const [all, setAll] = useState(false);
  const [scheduled, setScheduled] = useState<NextGame | null>(null);
  const [venue, setVenue] = useState("");
  const homeTeam = p.home ? teamById(p.home) : undefined;

  useEffect(() => {
    let on = true;
    const run = () => loadScores().then(g => { if (on) setGames(g); }).catch(() => { if (on) setGames(current => current ?? []); });
    void run(); const timer = setInterval(run, 30000);
    return () => { on = false; clearInterval(timer); };
  }, []);

  const teamNames = useMemo(() => p.followedTeams.map(id => teamById(id)?.name).filter((n): n is string => !!n), [p.followedTeams]);
  const leagues = useMemo(() => feedLeagues(interests).mine, [interests]);
  const today = useMemo(() => games ? pickNextGame(games, teamNames, leagues, !!homeTeam) : undefined, [games, teamNames, leagues, homeTeam]);

  // A verified fan whose team does not play today gets that team's next scheduled game.
  useEffect(() => {
    setScheduled(null);
    if (!homeTeam || !games || today) return;
    let on = true; const league = scheduleLeague(homeTeam.sourceUrl);
    if (!league) return;
    loadTeamSchedule(homeTeam.sourceUrl).then(list => {
      const g = nextScheduled(list); if (!on || !g) return;
      const mine: Side = { name: homeTeam.name, logo: homeTeam.logo, color: homeTeam.color };
      const opp: Side = g.opponentLogo ? { name: g.opponent, logo: g.opponentLogo } : { name: g.opponent };
      setScheduled({ league, eventId: g.id, date: g.date, home: g.home ? mine : opp, away: g.home ? opp : mine, names: [homeTeam.name] });
    }).catch(() => undefined);
    return () => { on = false; };
  }, [homeTeam, games, today]);

  const next: NextGame | null = today ? { league: today.league, eventId: today.eventId, home: today.home, away: today.away, names: [today.home.name, today.away.name], ...(today.date ? { date: today.date } : {}) } : scheduled;
  const nextKey = next ? `${next.league}/${next.eventId}` : "";
  useEffect(() => {
    setVenue("");
    if (!next) return;
    let on = true;
    loadGame(next.league, next.eventId, 0).then(d => { if (on && d.venue?.name) setVenue(d.venue.name); }).catch(() => undefined);
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nextKey]);

  const row = games ? liveNowGames(games, homeTeam?.name ?? null, all) : [];
  const anyLive = row.some(g => g.state === "in");
  const more = games ? liveNowGames(games, homeTeam?.name ?? null, true).length > liveNowGames(games, homeTeam?.name ?? null).length : false;
  const counts = next ? matchupCounts(next.names) : null;
  const scheduleTeam = counts?.teamIds.find(id => p.followedTeams.includes(id)) ?? counts?.teamIds[0];
  const short = (side: Side) => teamById(counts?.teamIds.find(id => teamById(id)?.name === side.name) ?? "") ? nickname(side.name) : side.name.split(" ").length > 2 ? nickname(side.name) : side.name;

  return <div className="fc-home">
    <header className="fc-home-intro"><h1>Here’s What’s on FanCircle</h1><p>Discover. Connect. Attend. Watch.</p></header>
    <GlassCarousel />

    <section className="fc-hsec" aria-label="Live scores">
      <div className="fc-hsec-head"><h2>{anyLive && <span className="fc-hlive-dot" aria-hidden="true" />}{anyLive || !games ? "Live Now" : "Today’s Games"}</h2>{(more || all) && <button type="button" className="fc-hsec-more" onClick={() => setAll(v => !v)}>{all ? "Live Only" : "See All"}<ChevronRight aria-hidden="true" /></button>}</div>
      {games === null ? <div className="fc-hlive-rail"><div className="fc-hlive-card is-empty" /><div className="fc-hlive-card is-empty" /></div>
        : row.length ? <div className="fc-hlive-rail">{row.map(game => <ScoreCard key={game.id} game={game} />)}</div>
        : <p className="fc-hempty">{homeTeam ? `${homeTeam.name} aren’t playing today.` : "No games today."}</p>}
    </section>

    <section className="fc-hsec" aria-label="Your next game">
      <div className="fc-hsec-head"><h2>Your Next Game</h2>{scheduleTeam ? <Link className="fc-hsec-more" to="/teams/$id" params={{ id: scheduleTeam }} search={{ tab: "Posts" }}>See All Games<ChevronRight aria-hidden="true" /></Link> : !homeTeam && <Link className="fc-hsec-more" to="/teams" search={{ q: "", league: "All", following: false }}>See All Games<ChevronRight aria-hidden="true" /></Link>}</div>
      {next && counts ? <article className="fc-hnext">
        <div className="fc-hnext-top">
          <TeamDisc side={next.home} />
          <div className="fc-hnext-info"><span className="fc-hnext-league">{next.league}</span><h3>{short(next.home)} vs {short(next.away)}</h3><p>{gameWhen(next.date)}</p>{venue && <p className="fc-hnext-venue"><MapPin aria-hidden="true" />{venue}</p>}</div>
          <TeamDisc side={next.away} />
        </div>
        <ul className="fc-hnext-stats">
          <li title="Shown once fan accounts are connected"><Users aria-hidden="true" /><div><strong>{counts.fansGoing ?? "—"}</strong><small>Fans Going</small></div></li>
          <li><Layers aria-hidden="true" /><div><strong>{counts.circles}</strong><small>Circles</small></div></li>
          <li><Martini aria-hidden="true" /><div><strong>{counts.watchParties}</strong><small>Watch Parties</small></div></li>
        </ul>
        <div className="fc-hnext-actions">
          <Link className="fc-hnext-buy" to="/games/$league/$id" params={{ league: next.league, id: next.eventId }}><Ticket aria-hidden="true" />Buy Tickets</Link>
          <Link className="fc-hnext-circle" to="/games/$league/$id/events" params={{ league: next.league, id: next.eventId }}><UsersRound aria-hidden="true" />Go With My Circle</Link>
        </div>
      </article> : <p className="fc-hempty">{games === null ? "Loading your next game…" : "No upcoming game yet."}</p>}
    </section>
  </div>;
}
