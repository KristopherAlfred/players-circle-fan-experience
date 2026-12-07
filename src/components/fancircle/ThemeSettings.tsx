import { Moon, Sun } from "lucide-react";
import { useFanTheme } from "@/lib/fancircle/theme";

export function ThemeSettings() {
  const [theme, setTheme] = useFanTheme();
  return <section className="fc-section fc-theme-settings"><h2>Settings</h2><p className="fc-muted">Appearance</p><div role="radiogroup" aria-label="Appearance" className="fc-theme-toggle">{([["dark", "Dark", Moon], ["light", "Light", Sun]] as const).map(([value, label, Icon]) => <button key={value} type="button" role="radio" aria-checked={theme === value} className={theme === value ? "is-active" : ""} onClick={() => setTheme(value)}><Icon size={18} />{label}</button>)}</div></section>;
}
