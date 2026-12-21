import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronRight, ExternalLink, MessageCircle, PlayCircle, Send, Sparkles, Swords, Users, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { loadGame, playoffRound, SCORE_FEEDS, type Highlight, type ScoreGame, type ScoreLeague, type ScoreSide } from "@/lib/fancircle/scores";
import { TEAM_PROFILES } from "@/lib/fancircle/teamCatalog";
import { useFanCirclePreview } from "./PreviewContext";
import { WinProbability } from "./TeamLiveGame";
import { LiveField } from "./LiveField";

type ChatMsg = { id: number; side: "away" | "home"; text: string };

function circleFor(side: ScoreSide) {
  const team = TEAM_PROFILES.find(t => t.name.toLowerCase() === side.name.toLowerCase());
  return team ? { team, circleId: `fan-circle-${team.id}` } : null;
}

export function GameCenterPage({ league, eventId }: { league: string; eventId: string }) {
  const valid = league in SCORE_FEEDS;
  const [data, setData] = useState<{ game: ScoreGame | null; highlights: Highlight[]; link: string; homeWin?: number | null } | null>(null);
  const [failed, setFailed] = useState(false);
  const [playingVideo, setPlayingVideo] = useState<Highlight | null>(null);
  const preview = useFanCirclePreview();

  useEffect(() => {
    if (!valid) return;
    let on = true;
    const run = () => loadGame(league as ScoreLeague, eventId, 30).then(d => { if (on) setData(d); }).catch(() => { if (on) setFailed(true); });
    run(); const t = setInterval(run, 30000);
    return () => { on = false; clearInterval(t); };
  }, [league, eventId, valid]);

  const game = data?.game;
  const circles = useMemo(() => game ? { away: circleFor(game.away), home: circleFor(game.home) } : { away: null, home: null }, [game]);

  if (!valid || failed) return <section className="fc-game-center"><p className="fc-muted">This game couldn't be loaded. Try another score from the home screen.</p></section>;
  if (!data) return <section className="fc-game-center"><p className="fc-muted">Loading game…</p></section>;
  if (!game) return <section className="fc-game-center"><p className="fc-muted">Game details are unavailable right now.</p></section>;

  const sides = (["away", "home"] as const);

  return <section className="fc-game-center">
    <div className="fc-game-hero">
      <p className="fc-eyebrow">{game.league} · {game.state === "in" ? <span className="fc-game-live">LIVE</span> : null} {game.detail}</p>
      {game.note && <p className={`fc-game-note${playoffRound(game.note) ? " is-playoff" : ""}`}>{game.note}</p>}
      <div className="fc-game-board">{sides.map((k, i) => <div key={k} className="fc-game-team">
        {game[k].logo && <img src={game[k].logo} alt="" />}<strong>{game[k].rank && <i className="fc-rank">#{game[k].rank}</i>}{game[k].abbr}</strong><small>{game[k].name}</small>
        {game.state !== "pre" && <b>{game[k].score}</b>}{i === 0 && <span className="fc-game-vs">VS</span>}
      </div>)}</div>
      <WinProbability game={game} homeWin={data.homeWin} />
      <small className="fc-muted">Updates every 30 secs</small>
    </div>
    <LiveField game={game} />

    {game.state !== "post" && <Link className="fc-gameday-cta" to="/games/$league/$id/events" params={{ league, id: eventId }}><Sparkles size={18} /><span><strong>Find watch parties &amp; events</strong><small>Tailgates, specials, player meetups and parties for this game</small></span><ChevronRight size={18} /></Link>}

    <div className="fc-rail-heading"><h2><PlayCircle size={16} /> Highlights</h2></div>
    {playingVideo?.video && <video className="fc-game-video" src={playingVideo.video} poster={playingVideo.thumb} controls autoPlay playsInline />}
    {data.highlights.length ? <div className="fc-game-highlights">{data.highlights.map(h => <button type="button" key={h.id} onClick={() => h.video ? setPlayingVideo(h) : h.link && window.open(h.link, "_blank", "noopener")} className="fc-game-highlight">
      {h.thumb && <img src={h.thumb} alt="" loading="lazy" />}<PlayCircle className="fc-game-play" /><span>{h.title}</span>
    </button>)}</div> : <p className="fc-muted fc-game-empty">No highlights posted yet for this game.</p>}
    <a className="fc-game-espn" href={data.link} target="_blank" rel="noopener noreferrer">Full game coverage <ExternalLink size={12} /></a>

    <div className="fc-rail-heading"><h2><Users size={16} /> Join a team circle</h2></div>
    <div className="fc-game-circles">{sides.map(k => { const c = circles[k]; const joined = c ? preview.joined.includes(c.circleId) : false; return <div key={k} className="fc-game-circle">
      {game[k].logo && <img src={game[k].logo} alt="" />}<strong>{c ? `${c.team.name} Fan Circle` : `${game[k].name} fans`}</strong>
      {c ? <><Button size="sm" className={joined ? "fc-joined" : ""} onClick={() => preview.toggleJoin(c.circleId)}>{joined ? "Joined" : "Join circle"}</Button><Link to="/circles/$id" params={{ id: c.circleId }} className="fc-game-circle-link">Open</Link></> : <small className="fc-muted">Circle coming soon</small>}
    </div>; })}</div>

    <CircleBattle game={game} />
  </section>;
}

/** Local-only rivalry chat and tap battle for one game; reused on team and circle pages. */
export function CircleBattle({ game }: { game: ScoreGame }) {
  const sides = (["away", "home"] as const);
  const [mySide, setMySide] = useState<"away" | "home" | null>(null);
  const [chat, setChat] = useState<ChatMsg[]>([]);
  const [draft, setDraft] = useState("");
  const [taps, setTaps] = useState({ away: 0, home: 0 });
  const total = taps.away + taps.home || 1;
  const send = () => { if (!mySide || !draft.trim()) return; setChat(c => [...c, { id: Date.now(), side: mySide, text: draft.trim().slice(0, 200) }]); setDraft(""); };
  return <>
    <div className="fc-rail-heading"><h2><Swords size={16} /> Circle Battle</h2></div>
    <div className="fc-game-battle">
      <p className="fc-muted">Pick your side, then trash-talk and tap to power up your circle. Preview only — messages and taps stay on this device for this visit.</p>
      <div className="fc-game-pick">{sides.map(k => <Button key={k} variant="outline" className={mySide === k ? "fc-active" : ""} onClick={() => setMySide(k)}>{game[k].abbr}</Button>)}</div>
      <div className="fc-game-meter"><span style={{ width: `${(taps.away / total) * 100}%` }} /><em>{game.away.abbr} {taps.away}</em><em>{taps.home} {game.home.abbr}</em></div>
      <Button className="fc-game-tap" disabled={!mySide} onClick={() => mySide && setTaps(t => ({ ...t, [mySide]: t[mySide] + 1 }))}><Zap size={16} />{mySide ? `Tap for ${game[mySide].abbr}!` : "Pick a side to play"}</Button>
      <div className="fc-game-chat" aria-label="Battle chat">
        {chat.length ? chat.map(m => <p key={m.id} className={`fc-game-msg is-${m.side}`}><b>{game[m.side].abbr} fan</b>{m.text}</p>) : <p className="fc-muted"><MessageCircle size={12} /> No messages yet — start the rivalry.</p>}
      </div>
      <form className="fc-game-compose" onSubmit={e => { e.preventDefault(); send(); }}>
        <input aria-label="Battle chat message" maxLength={200} placeholder={mySide ? `Talk for ${game[mySide].abbr}…` : "Pick a side to chat"} disabled={!mySide} value={draft} onChange={e => setDraft(e.target.value)} />
        <Button type="submit" size="icon" disabled={!mySide || !draft.trim()} aria-label="Send message"><Send size={14} /></Button>
      </form>
    </div>
  </>;
}
