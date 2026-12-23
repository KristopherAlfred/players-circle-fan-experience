// The teams a fan follows and the circles they joined, kept in this browser until company accounts are connected, so what they chose when
// they first opened FanCircle is still there next time. Never proof of membership of anything.
const KEY = "fancircle-picks-v1";
export type FanPicks = { teams: string[]; circles: string[] };
const ids = (v: unknown) => Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && x.length > 0 && x.length < 90))].slice(0, 200) : [];
export function readPicks(raw: string | null): FanPicks { try { const v = JSON.parse(raw ?? "{}") as Record<string, unknown>; return { teams: ids(v["teams"]), circles: ids(v["circles"]) }; } catch { return { teams: [], circles: [] }; } }
export function loadPicks(): FanPicks { try { return readPicks(localStorage.getItem(KEY)); } catch { return { teams: [], circles: [] }; } }
export function savePicks(picks: FanPicks) { try { localStorage.setItem(KEY, JSON.stringify(picks)); } catch { /* Private browsing: this visit only. */ } }
/** Following a team puts the fan in its circle too, as the Follow button does. */
export const withTeamCircles = (teams: string[], circles: string[]) => [...new Set([...circles, ...teams.map(id => `fan-circle-${id}`)])];
