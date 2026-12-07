import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronRight, Trophy } from "lucide-react";
import { loadTeamRanking, type TeamRanking } from "@/lib/fancircle/rankings";
import { loadPlayoffGames, playoffRound, type ScoreGame, type ScoreSide } from "@/lib/fancircle/scores";
import { scheduleLeague } from "@/lib/fancircle/teamSchedule";

type Team = { name: string; sourceUrl?: string };

/** The team's national ranking, shown only when a poll lists it. */
export function TeamRank({ team }: { team: Team }) {
  const [ranking, setRanking] = useState<TeamRanking | null>(null);
  useEffect(() => {
    let on = true; setRanking(null);
    loadTeamRanking(team.sourceUrl).then(r => { if (on) setRanking(r); });
    return () => { on = false; };
  }, [team.sourceUrl]);
  if (!ranking) return null;
  return <p className="fc-team-rank" aria-label={`Ranked number ${ranking.rank}, ${ranking.label}`}><strong>#{ranking.rank}</strong><span>{ranking.label}</span></p>;
}

const sideLabel = (s: ScoreSide) => s.abbr === "TBD" || !s.name ? "To be decided" : s.name;
const when = (g: ScoreGame) => g.date ? new Date(g.date).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }) : "";
const mine = (g: ScoreGame, name: string) => [g.home, g.away].some(s => s.name.toLowerCase() === name.toLowerCase());

/** The College Football Playoff for a team that is in it: who it plays next, then every playoff game. */
export function TeamPlayoff({ team }: { team: Team }) {
  const [games, setGames] = useState<ScoreGame[]>([]);
  const college = scheduleLeague(team.sourceUrl) === "CFB";
  useEffect(() => {
    if (!college) return;
    let on = true;
    loadPlayoffGames().then(g => { if (on) setGames(g); });
    return () => { on = false; };
  }, [college]);
  const own = games.filter(g => mine(g, team.name));
  if (!college || !own.length) return null;
  const next = own.find(g => g.state !== "post") ?? own[own.length - 1];
  if (!next) return null;
  const me = next.home.name.toLowerCase() === team.name.toLowerCase() ? next.home : next.away;
  const opp = me === next.home ? next.away : next.home;
  return <section className="fc-playoff" aria-label="College Football Playoff">
    <header><Trophy size={15} /><h2>College Football Playoff</h2></header>
    <Link className="fc-playoff-next" to="/games/$league/$id" params={{ league: "CFB", id: next.eventId }}>
      <small>{playoffRound(next.note)} · {next.state === "post" ? "Final" : next.state === "in" ? "Live now" : when(next)}</small>
      <div><span>{me.logo && <img src={me.logo} alt="" />}{me.rank && <i className="fc-rank">#{me.rank}</i>}<strong>{me.abbr}</strong>{next.state !== "pre" && <b>{me.score}</b>}</span><em>vs</em><span>{opp.logo && <img src={opp.logo} alt="" />}{opp.rank && <i className="fc-rank">#{opp.rank}</i>}<strong>{opp.abbr === "TBD" ? "TBD" : opp.abbr}</strong>{next.state !== "pre" && <b>{opp.score}</b>}</span></div>
      <p>{opp.abbr === "TBD" || !opp.name ? "Opponent decided by the round before" : `${next.state === "post" ? "Played" : "Plays"} ${opp.name}`}{next.note ? ` · ${next.note}` : ""}</p>
    </Link>
    <details>
      <summary>Full playoff schedule<ChevronRight size={14} /></summary>
      <ul>{games.map(g => <li key={g.id} className={mine(g, team.name) ? "is-mine" : ""}><Link to="/games/$league/$id" params={{ league: "CFB", id: g.eventId }}>
        <small>{playoffRound(g.note)} · {when(g)}</small>
        <span>{g.away.rank ? `#${g.away.rank} ` : ""}{sideLabel(g.away)}{g.state !== "pre" ? ` ${g.away.score}` : ""} <em>at</em> {g.home.rank ? `#${g.home.rank} ` : ""}{sideLabel(g.home)}{g.state !== "pre" ? ` ${g.home.score}` : ""}</span>
      </Link></li>)}</ul>
    </details>
  </section>;
}
