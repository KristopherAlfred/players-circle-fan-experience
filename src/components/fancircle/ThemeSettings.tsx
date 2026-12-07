import { Moon, SlidersHorizontal, Sun } from "lucide-react";
import { EVENT_OPTIONS, SPORT_OPTIONS, openInterests, useFanInterests } from "@/lib/fancircle/fanInterests";
import { useFanTheme } from "@/lib/fancircle/theme";

export function ThemeSettings() {
  const [theme, setTheme] = useFanTheme();
  const interests = useFanInterests();
  const picked = [...SPORT_OPTIONS, ...EVENT_OPTIONS].filter(o => interests?.sports.includes(o.id) || interests?.events.includes(o.id));
  return <section className="fc-section fc-theme-settings"><h2>Settings</h2><p className="fc-muted">Appearance</p><div role="radiogroup" aria-label="Appearance" className="fc-theme-toggle">{([["dark", "Dark", Moon], ["light", "Light", Sun]] as const).map(([value, label, Icon]) => <button key={value} type="button" role="radio" aria-checked={theme === value} className={theme === value ? "is-active" : ""} onClick={() => setTheme(value)}><Icon size={18} />{label}</button>)}</div>
    <p className="fc-muted">Your interests</p>
    <div className="fc-interest-summary">{picked.length ? picked.map(o => <span key={o.id}>{o.icon} {o.label}</span>) : <span>Everything · no picks yet</span>}</div>
    <button type="button" className="fc-interest-edit" onClick={openInterests}><SlidersHorizontal size={16} />Edit my interests</button></section>;
}
