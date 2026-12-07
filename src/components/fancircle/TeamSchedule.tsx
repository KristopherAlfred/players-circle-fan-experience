import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { CalendarDays, PlayCircle } from "lucide-react";
import { loadTeamSchedule, scheduleLeague, scheduleSource, scheduleWindow, type ScheduleGame } from "@/lib/fancircle/teamSchedule";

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
  if (!supported) return null;
  return <section className="fc-schedule" aria-label={`${team.name} schedule`}>
    <header><CalendarDays size={15} /><h2>{team.name} schedule</h2></header>
    {failed && <p className="fc-schedule-empty">Schedule is unavailable right now.</p>}
    {!failed && !games && <p className="fc-schedule-empty">Loading schedule…</p>}
    {games && !games.length && <p className="fc-schedule-empty">No upcoming games listed.</p>}
    {games && games.some(g => g.state === "post") && league && <p className="fc-schedule-hint"><PlayCircle size={11} />Tap a past game to watch its highlights</p>}
    {games && games.length > 0 && <ul>{games.map(g => {
      const row = <>
        <span className="fc-schedule-date">{new Date(g.date).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}<small>{g.state === "post" ? "Final" : g.state === "in" ? "Live" : new Date(g.date).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</small></span>
        <span className="fc-schedule-opp">{g.opponentLogo && <img src={g.opponentLogo} alt="" />}<span>{g.home ? "vs" : "@"} {g.opponent}</span></span>
        {g.result && <b className={g.result.startsWith("W") ? "is-win" : ""}>{g.result}</b>}
      </>;
      const open = league && g.state !== "pre";
      return <li key={g.id} className={`is-${g.state}${open ? " is-link" : ""}`}>{open
        ? <Link to="/games/$league/$id" params={{ league, id: g.id }} aria-label={`${g.home ? "vs" : "at"} ${g.opponent} — ${g.state === "post" ? "watch highlights" : "open live game"}`}>{row}<PlayCircle className="fc-schedule-play" size={16} /></Link>
        : row}</li>;
    })}</ul>}
  </section>;
}
