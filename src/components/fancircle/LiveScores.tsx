import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";

type Side = { abbr: string; score: string; logo?: string };
type Game = { id: string; league: string; state: string; detail: string; away: Side; home: Side };

const FEEDS = [["NFL", "football/nfl"], ["NBA", "basketball/nba"], ["NHL", "hockey/nhl"], ["WNBA", "basketball/wnba"], ["MLB", "baseball/mlb"], ["CFB", "football/college-football"], ["CBB", "basketball/mens-college-basketball"]] as const;
const ORDER: Record<string, number> = { in: 0, post: 1, pre: 2 };

function side(c: any): Side { return { abbr: c?.team?.abbreviation ?? "—", score: c?.score ?? "", logo: c?.team?.logo }; }

async function load(): Promise<Game[]> {
  const all = await Promise.all(FEEDS.map(async ([league, path]) => {
    try {
      const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${path}/scoreboard`);
      if (!r.ok) return [];
      const d = await r.json();
      return (d.events ?? []).map((e: any): Game => {
        const c = e.competitions?.[0]?.competitors ?? [];
        return { id: `${league}-${e.id}`, league, state: e.status?.type?.state ?? "pre", detail: e.status?.type?.shortDetail ?? "", home: side(c.find((x: any) => x.homeAway === "home")), away: side(c.find((x: any) => x.homeAway === "away")) };
      });
    } catch { return []; }
  }));
  return all.flat().sort((a, b) => (ORDER[a.state] ?? 3) - (ORDER[b.state] ?? 3)).slice(0, 16);
}

export function LiveScores() {
  const [games, setGames] = useState<Game[] | null>(null);
  useEffect(() => {
    let on = true;
    const run = () => load().then(g => { if (on) setGames(g); });
    run(); const t = setInterval(run, 30000);
    return () => { on = false; clearInterval(t); };
  }, []);
  const [playing, setPlaying] = useState(false);
  useEffect(() => { setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  const live = games?.some(g => g.state === "in");
  return <section className="fc-live-scores" aria-label="Game scores">
    <div className="fc-live-head"><h2>{live ? <><span className="fc-live-dot" />Live Scores</> : "Scores"}</h2><small>ESPN · every 30s</small><button type="button" className="fc-ticker-toggle" onClick={() => setPlaying(p => !p)} aria-label={playing ? "Pause scores" : "Play scores"}>{playing ? <Pause size={11} /> : <Play size={11} />}</button></div>
    {games === null ? <p className="fc-muted">Loading scores…</p> : !games.length ? <p className="fc-muted">No games today.</p> :
      <div className="fc-ticker-window"><div className={`fc-ticker-track${playing ? "" : " is-paused"}`} style={{ ["--fc-ticker-duration" as string]: `${games.length * 4}s` }}>{[...games, ...games].map((g, idx) => <article key={`${g.id}-${idx}`} aria-hidden={idx >= games.length ? true : undefined} className={`fc-ticker-chip${g.state === "in" ? " is-live" : ""}`}>
        <span className="fc-ticker-league">{g.league}</span>
        {[g.away, g.home].map((s, i) => <span key={i} className="fc-ticker-team">{s.logo && <img src={s.logo} alt="" />}<strong>{s.abbr}</strong>{g.state !== "pre" && <b>{s.score}</b>}</span>)}
        <em>{g.state === "in" ? "LIVE · " : ""}{g.detail}</em>
      </article>)}</div></div>}
  </section>;
}
