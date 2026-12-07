import { useEffect, useState } from "react";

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
  const live = games?.some(g => g.state === "in");
  return <section className="fc-live-scores" aria-label="Game scores">
    <div className="fc-live-head"><h2>{live ? <><span className="fc-live-dot" />Live Scores</> : "Scores"}</h2><small>Data from ESPN · updates every 30s</small></div>
    {games === null ? <p className="fc-muted">Loading scores…</p> : !games.length ? <p className="fc-muted">No games today.</p> :
      <div className="fc-live-rail">{games.map(g => <article key={g.id} className={`fc-score-card${g.state === "in" ? " is-live" : ""}`}>
        <header><span>{g.league}</span><em>{g.state === "in" ? "LIVE · " : ""}{g.detail}</em></header>
        {[g.away, g.home].map((s, i) => <div key={i} className="fc-score-row">{s.logo ? <img src={s.logo} alt="" /> : <i />}<strong>{s.abbr}</strong><b>{g.state === "pre" ? "" : s.score}</b></div>)}
      </article>)}</div>}
  </section>;
}
