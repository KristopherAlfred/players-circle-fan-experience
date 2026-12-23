// The companion's shared state: what it is feeling, where it should be and what the fan has chosen for it.
// Kept outside React so the render loop reads it every frame without re-rendering a page.
import { useSyncExternalStore } from "react";
import { teamById } from "../teamCatalog";

export type CompanionState = "idle" | "greeting" | "listening" | "thinking" | "speaking" | "excited" | "success" | "error";
export type CompanionMove = "wink" | "blink" | "bounce" | "lap";
export type CompanionPrefs = { teamId: string | null; updates: boolean; roam: boolean; voice: boolean };
export type CompanionBubble = { id: number; text: string; to?: { league: string; id: string } };
export type CompanionSnapshot = { state: CompanionState; prefs: CompanionPrefs; bubble: CompanionBubble | null; flying: boolean };

export const DEFAULT_PREFS: CompanionPrefs = { teamId: null, updates: true, roam: false, voice: true };
const KEY = "fancircle-companion-v1";
export function readPrefs(raw: string | null): CompanionPrefs {
  try {
    const v = JSON.parse(raw ?? "null") as Partial<Record<keyof CompanionPrefs, unknown>> | null;
    if (!v || typeof v !== "object") return DEFAULT_PREFS;
    return { teamId: typeof v.teamId === "string" && teamById(v.teamId) ? v.teamId : null, updates: v.updates !== false, roam: v.roam === true, voice: v.voice !== false };
  } catch { return DEFAULT_PREFS; }
}

/** Values the render loop reads and writes directly. Never read these while rendering React. */
export const live = {
  /** Loudness, 0 to 1: the microphone while listening, the spoken reply while speaking. */
  level: 0,
  /** Where the companion is on the phone screen, in CSS pixels from its top left, and its radius. */
  at: { x: 0, y: 0, r: 0 },
  /** The place on the AI page it rests in; null on every other page. */
  slot: null as HTMLElement | null,
  /** Until this time it keeps out of the way, because the fan is scrolling or typing. */
  hushUntil: 0,
  /** The last page the fan was on before the AI page. */
  from: "",
  /** Held still, for example while its menu is open. */
  hold: false,
  moves: [] as { move: CompanionMove; at: number }[],
};

let snap: CompanionSnapshot = { state: "idle", prefs: DEFAULT_PREFS, bubble: null, flying: false };
const SERVER = snap;
const listeners = new Set<() => void>();
const emit = (next: Partial<CompanionSnapshot>) => { snap = { ...snap, ...next }; listeners.forEach(fn => fn()); };
export const companion = () => snap;
export function useCompanion(): CompanionSnapshot {
  return useSyncExternalStore(fn => { listeners.add(fn); return () => { listeners.delete(fn); }; }, () => snap, () => SERVER);
}

let settle: ReturnType<typeof setTimeout> | undefined;
/** Shows a feeling. With `forMs` it settles into `then` afterwards; a newer feeling always wins. */
export function feel(state: CompanionState, forMs?: number, then: CompanionState = "idle") {
  clearTimeout(settle);
  if (snap.state !== state) emit({ state });
  if (forMs) settle = setTimeout(() => { if (snap.state === state) emit({ state: then }); }, forMs);
}
const clock = () => (typeof performance === "undefined" ? 0 : performance.now());
export function move(name: CompanionMove) { live.moves = [...live.moves.filter(m => m.move !== name), { move: name, at: clock() }].slice(-6); if (name === "lap") { emit({ flying: true }); } }
export const landed = () => { if (snap.flying) emit({ flying: false }); };

export function setPrefs(patch: Partial<CompanionPrefs>) {
  const prefs = { ...snap.prefs, ...patch };
  emit({ prefs });
  try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* Private browsing: the choice lasts for this visit. */ }
}
export function restorePrefs() { try { emit({ prefs: readPrefs(localStorage.getItem(KEY)) }); } catch { /* Defaults stay. */ } }

let bubbleTimer: ReturnType<typeof setTimeout> | undefined; let bubbleId = 0;
export function say(text: string, to?: CompanionBubble["to"], forMs = 7000) {
  clearTimeout(bubbleTimer);
  emit({ bubble: { id: ++bubbleId, text, ...(to ? { to } : {}) } });
  bubbleTimer = setTimeout(() => emit({ bubble: null }), forMs);
}
export const hush = () => { clearTimeout(bubbleTimer); if (snap.bubble) emit({ bubble: null }); };

/** Things a fan asks the companion itself to do, spoken or typed. Null when the words are for the agents. */
export type CompanionCommand = "wink" | "lap" | "roam" | "rest" | "bounce";
export function companionCommand(text: string): CompanionCommand | null {
  const t = text.toLowerCase().replace(/[^a-z' ]+/g, " ").replace(/\s+/g, " ").trim();
  if (t.split(" ").length > 9) return null;
  if (/\bwink\b/.test(t)) return "wink";
  if (/\b(stop (flying|following|moving)|come (back|home|here)|go (home|back|rest)|sit still|stay (here|put)|land)\b/.test(t)) return "rest";
  if (/\b(follow me|come with me|fly with me|keep flying|stay with me|roam)\b/.test(t)) return "roam";
  if (/\b(fly|zoom|do a (lap|loop|flip))\b/.test(t) && !/\b(flight|tickets?|game|to)\b/.test(t)) return "lap";
  if (/\b(dance|bounce|jump|celebrate|do a trick)\b/.test(t)) return "bounce";
  return null;
}
