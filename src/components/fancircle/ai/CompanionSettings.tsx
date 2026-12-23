import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Search, X } from "lucide-react";
import { feel, setPrefs, useCompanion } from "@/lib/fancircle/ai/companion";
import { forget, forgetAll, forgetName, setMemory, useMemory } from "@/lib/fancircle/ai/memory";
import { cssRgb, glassPalette, teamColors } from "@/lib/fancircle/ai/teamColors";
import { canSpeak } from "@/lib/fancircle/ai/voice";
import { TEAM_PROFILES } from "@/lib/fancircle/teamCatalog";
import { StillOrb } from "./CompanionLayer";

const LEAGUES = ["NFL", "NBA", "College", "MLB", "NHL", "WNBA", "MLS"] as const;
const paint = (id: string | null) => { const p = glassPalette(teamColors(id)); return { "--co-deep": cssRgb(p.deep), "--co-body": cssRgb(p.body), "--co-rim": cssRgb(p.rim), "--co-glow": cssRgb(p.glow) } as React.CSSProperties; };

/** Makes the companion the fan's own: their team's colours and scores, and whether it flies along. */
export function CompanionSettings({ followed, onClose }: { followed: string[]; onClose: () => void }) {
  const { prefs } = useCompanion(), mem = useMemory(); const [sure, setSure] = useState(false); const [query, setQuery] = useState(""); const [league, setLeague] = useState<string>(() => TEAM_PROFILES.find(t => t.id === prefs.teamId)?.league ?? "NFL");
  const sheet = useRef<HTMLDivElement>(null), back = useRef<Element | null>(null);
  useEffect(() => {
    back.current = document.activeElement; sheet.current?.querySelector<HTMLElement>("button")?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); if (e.key !== "Tab" || !sheet.current) return; const all = [...sheet.current.querySelectorAll<HTMLElement>("button,input")].filter(x => !x.hasAttribute("disabled")), first = all[0], last = all[all.length - 1]; if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); } };
    window.addEventListener("keydown", key); return () => { window.removeEventListener("keydown", key); if (back.current instanceof HTMLElement) back.current.focus(); };
  }, [onClose]);
  const teams = useMemo(() => { const q = query.trim().toLowerCase(); const list = q ? TEAM_PROFILES.filter(t => `${t.name} ${t.place} ${t.league}`.toLowerCase().includes(q)) : TEAM_PROFILES.filter(t => t.league === league); return [...list].sort((a, b) => Number(followed.includes(b.id)) - Number(followed.includes(a.id)) || a.name.localeCompare(b.name)).slice(0, 80); }, [query, league, followed]);
  const pick = (id: string | null) => { setPrefs({ teamId: id }); feel("excited", 1800); };
  const toggle = (key: "updates" | "roam" | "voice", label: string, note: string) => <button type="button" role="switch" aria-checked={prefs[key]} className="fc-ai-switch" onClick={() => setPrefs({ [key]: !prefs[key] })}><span><strong>{label}</strong><small>{note}</small></span><i aria-hidden="true" /></button>;
  return <div className="fc-ai-sheet-back" onClick={e => { if (e.target === e.currentTarget) onClose(); }}><div className="fc-ai-sheet" ref={sheet} role="dialog" aria-modal="true" aria-labelledby="fc-ai-sheet-title">
    <header><h2 id="fc-ai-sheet-title">Make it yours</h2><button type="button" aria-label="Close" onClick={onClose}><X /></button></header>
    <label className="fc-ai-find"><Search aria-hidden="true" /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Find your team" aria-label="Find your team" /></label>
    {!query && <div className="fc-ai-leagues" role="group" aria-label="League">{LEAGUES.map(l => <button key={l} type="button" aria-pressed={league === l} onClick={() => setLeague(l)}>{l}</button>)}</div>}
    <div className="fc-ai-teams" role="group" aria-label="Favorite team">
      <button type="button" aria-pressed={!prefs.teamId} onClick={() => pick(null)} style={paint(null)}><StillOrb /><span>FanCircle red</span>{!prefs.teamId && <Check aria-hidden="true" />}</button>
      {teams.map(t => <button key={t.id} type="button" aria-pressed={prefs.teamId === t.id} onClick={() => pick(t.id)} style={paint(t.id)}><StillOrb /><span>{t.name}</span>{prefs.teamId === t.id && <Check aria-hidden="true" />}</button>)}
      {!teams.length && <p>No team matches “{query}”.</p>}
    </div>
    <div className="fc-ai-switches">{toggle("updates", "Game updates", prefs.teamId ? "Scores and finals while FanCircle is open" : "Pick a team to turn this on")}{toggle("roam", "Fly with me", "It comes along to every page")}{canSpeak() && toggle("voice", "Spoken replies", "Answers out loud when you use the mic")}<button type="button" role="switch" aria-checked={mem.on} className="fc-ai-switch" onClick={() => setMemory(!mem.on)}><span><strong>Memory</strong><small>Saved on this device, and shared with the AI when you chat</small></span><i aria-hidden="true" /></button></div>
    {(mem.name || mem.facts.length > 0) && <section className="fc-ai-memory" aria-labelledby="fc-ai-memory-title"><h3 id="fc-ai-memory-title">What I remember</h3><ul>{mem.name && <li><span>You go by {mem.name}</span><button type="button" aria-label="Forget your name" onClick={forgetName}><X /></button></li>}{mem.facts.map(f => <li key={f.id}><span>{f.text}</span><button type="button" aria-label={`Forget: ${f.text}`} onClick={() => { forget(f.id); }}><X /></button></li>)}</ul>
      <button type="button" className="fc-ai-quiet" onClick={() => { if (sure) forgetAll(); setSure(!sure); }}>{sure ? "Tap again to forget everything" : "Forget everything"}</button></section>}
  </div></div>;
}
