import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { CalendarDays, ChevronRight, PlayCircle, Sparkles, TrendingUp, Trophy } from "lucide-react";
import { loadTeamSchedule, scheduleLeague, scheduleSource, scheduleWindow, teamWinChance, type ScheduleGame } from "@/lib/fancircle/teamSchedule";
import { loadGame, playoffRound } from "@/lib/fancircle/scores";

export function TeamSchedule({ team }: { team: { name: string; sourceUrl?: string } }) {
  const [games, setGames] = useState<ScheduleGame[] | null>(null);
  const [failed, setFailed] = useState(false);
  const supported = Boolean(scheduleSource(team.sourceUrl));
  useEffect(() => {
    if (!supported) return;
    let alive = true;
    loadTeamSchedule(team.sourceUrl).then(g => alive && setGames(scheduleWindow(g))).catch(() => alive && setFailed(true));
    return () => { alive = false; };
  }, [team.sourceUrl, supported]);
  const league = scheduleLeague(team.sourceUrl);
  // Pregame win chances for the upcoming games, where the scores feed publishes a projection; games without one show none.
  const [chances, setChances] = useState<Record<string, number>>({});
  const upcoming = (games ?? []).filter(g => g.state === "pre").map(g => `${g.id}:${g.home ? 1 : 0}`).join(",");
  useEffect(() => {
    if (!league || !upcoming) return;
    let alive = true;
    for (const entry of upcoming.split(",")) {
      const [id = "", home] = entry.split(":");
      loadGame(league, id, 0).then(g => { const chance = teamWinChance(g.homeWin, home === "1"); if (alive && chance !== null) setChances(c => ({ ...c, [id]: chance })); }).catch(() => undefined);
    }
    return () => { alive = false; };
  }, [league, upcoming]);
  const anyChance = (games ?? []).some(g => g.state === "pre" && chances[g.id] !== undefined);
  if (!supported) return null;
  return <section className="fc-schedule" aria-label={`${team.name} schedule`}>
    <header><CalendarDays size={15} /><h2>{team.name} schedule</h2></header>
    {failed && <p className="fc-schedule-empty">Schedule is unavailable right now.</p>}
    {!failed && !games && <p className="fc-schedule-empty">Loading schedule…</p>}
    {games && !games.length && <p className="fc-schedule-empty">No upcoming games listed.</p>}
    {games && games.some(g => g.state === "post") && league && <p className="fc-schedule-hint"><PlayCircle size={11} />Tap a past game to watch its highlights</p>}
    {anyChance && <p className="fc-schedule-hint"><TrendingUp size={11} />Win chances are pregame projections and can change</p>}
    {games && games.length > 0 && <ul>{games.map(g => {
      const row = <>
        <span className="fc-schedule-date">{new Date(g.date).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}<small>{g.state === "post" ? "Final" : g.state === "in" ? "Live" : new Date(g.date).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</small></span>
        <span className="fc-schedule-opp">{g.opponentLogo && <img src={g.opponentLogo} alt="" />}<span>{g.home ? "vs" : "@"} {g.opponentRank ? <i className="fc-rank">#{g.opponentRank}</i> : null}{g.opponent === "TBD" ? "Opponent to be decided" : g.opponent}{g.note && <small className={playoffRound(g.note) ? "is-playoff" : ""}>{playoffRound(g.note) ? <Trophy size={10} /> : null}{g.note}</small>}</span></span>
        {g.result && <b className={g.result.startsWith("W") ? "is-win" : ""}>{g.result}</b>}
        {g.state === "pre" && chances[g.id] !== undefined && <span className="fc-schedule-chance" aria-label={`${team.name} win chance ${chances[g.id]}%`}><strong>{chances[g.id]}%</strong><small>to win</small><i><i style={{ width: `${chances[g.id]}%` }} /></i></span>}
      </>;
      const open = league && g.state !== "pre";
      if (league && g.state === "pre") return <li key={g.id} className="is-pre is-plan"><div className="fc-schedule-row">{row}</div><Link className="fc-schedule-find" to="/games/$league/$id/events" params={{ league, id: g.id }} aria-label={`Find watch parties and events for ${g.home ? "vs" : "at"} ${g.opponent}`}><Sparkles size={12} />Find watch parties &amp; events<ChevronRight size={13} /></Link></li>;
      return <li key={g.id} className={`is-${g.state}${open ? " is-link" : ""}`}>{open
        ? <Link to="/games/$league/$id" params={{ league, id: g.id }} aria-label={`${g.home ? "vs" : "at"} ${g.opponent} — ${g.state === "post" ? "watch highlights" : "open live game"}`}>{row}<PlayCircle className="fc-schedule-play" size={16} /></Link>
        : row}</li>;
    })}</ul>}
  </section>;
}
