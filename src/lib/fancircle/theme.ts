import { useEffect, useState } from "react";

export type FanTheme = "dark" | "light";
const KEY = "fancircle-theme";
const EVENT = "fancircle-theme-change";

export function useFanTheme(): [FanTheme, (t: FanTheme) => void] {
  const [theme, setThemeState] = useState<FanTheme>("dark");
  useEffect(() => {
    const read = () => setThemeState(localStorage.getItem(KEY) === "light" ? "light" : "dark");
    read();
    window.addEventListener(EVENT, read);
    return () => window.removeEventListener(EVENT, read);
  }, []);
  const setTheme = (t: FanTheme) => { localStorage.setItem(KEY, t); window.dispatchEvent(new Event(EVENT)); };
  return [theme, setTheme];
}
