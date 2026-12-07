import { useEffect, useState } from "react";
import { Trophy } from "lucide-react";
import { CFP_ROUNDS, cfpSeasonYear, loadCfpBracket, type CfpGame, type CfpTeam } from "@/lib/fancircle/cfpBracket";

function Row({ t }: { t: CfpTeam }) {
  return <div className={`fc-cfp-team${t.winner ? " is-winner" : ""}`}>
    {t.seed && <span className="fc-cfp-seed">{t.seed}</span>}
    {t.logo ? <img src={t.logo} alt="" /> : <span className="fc-cfp-logo" />}
    <span className="fc-cfp-name">{t.name}</span>
    <b>{t.score ?? ""}</b>
  </div>;
}

export function CfpBracket() {
  const [season, setSeason] = useState(() => cfpSeasonYear(new Date()));
  const [games, setGames] = useState<CfpGame[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    const run = () => loadCfpBracket().then(r => { if (alive) { setSeason(r.season); setGames(r.games); setFailed(false); } }).catch(() => alive && setFailed(true));
    void run();
    const id = window.setInterval(run, 60000);
    return () => { alive = false; window.clearInterval(id); };
  }, []);
  return <section className="fc-cfp" aria-label="College Football Playoff bracket">
    <header><Trophy size={16} /><h2>College Football Playoff {season}–{String(season + 1).slice(2)}</h2></header>
    {failed && !games && <p className="fc-cfp-empty">Bracket is unavailable right now.</p>}
    {!failed && !games && <p className="fc-cfp-empty">Loading bracket…</p>}
    {games && games.length === 0 && <p className="fc-cfp-empty">The {season} bracket appears once the playoff field is announced.</p>}
    {games && games.length > 0 && <div className="fc-cfp-rounds">{CFP_ROUNDS.map(round => {
      const list = games.filter(g => g.round === round);
      return <div className="fc-cfp-round" key={round}><h3>{round}</h3>{list.length === 0 ? <p className="fc-cfp-tbd">TBD</p> : list.map(g => <div className={`fc-cfp-game is-${g.state}`} key={g.id}><small>{g.bowl} · {g.state === "pre" ? new Date(g.date).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : g.detail}</small><Row t={g.away} /><Row t={g.home} /></div>)}</div>;
    })}</div>}
  </section>;
}
