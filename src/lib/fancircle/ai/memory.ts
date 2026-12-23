// What the companion remembers about a fan between visits. It lives only in this browser: the app has no accounts to keep it in.
// The fan can read it, remove any line, wipe it or turn it off in "Make it yours".
import { useSyncExternalStore } from "react";

export type Fact = { id: string; text: string; at: string };
export type Memory = { on: boolean; name: string; facts: Fact[]; chat: { ask: string; say: string }[]; chatAt: string };
const KEY = "fancircle-companion-memory-v1", MOST = 40, LONGEST = 160;
export const EMPTY: Memory = { on: true, name: "", facts: [], chat: [], chatAt: "" };
const line = (v: unknown, max: number) => typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";

export function readMemory(raw: string | null): Memory {
  try {
    const v = JSON.parse(raw ?? "null") as Record<string, unknown> | null; if (!v || typeof v !== "object") return EMPTY;
    const facts = (Array.isArray(v["facts"]) ? v["facts"] as Record<string, unknown>[] : []).map(f => ({ id: line(f?.["id"], 12), text: line(f?.["text"], LONGEST), at: line(f?.["at"], 30) })).filter(f => f.id && f.text).slice(-MOST);
    const chat = (Array.isArray(v["chat"]) ? v["chat"] as Record<string, unknown>[] : []).map(t => ({ ask: line(t?.["ask"], 400), say: line(t?.["say"], 600) })).filter(t => t.ask && t.say).slice(-6);
    return { on: v["on"] !== false, name: line(v["name"], 30), facts, chat, chatAt: line(v["chatAt"], 30) };
  } catch { return EMPTY; }
}
let mem: Memory = EMPTY; const listeners = new Set<() => void>();
function keep(next: Memory) { mem = next; listeners.forEach(fn => fn()); try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* Private browsing: it lasts for this visit. */ } }
export const memory = () => mem;
export function useMemory(): Memory { return useSyncExternalStore(fn => { listeners.add(fn); return () => { listeners.delete(fn); }; }, () => mem, () => EMPTY); }
export function restoreMemory() { try { mem = readMemory(localStorage.getItem(KEY)); listeners.forEach(fn => fn()); } catch { /* Starts fresh. */ } }

/** Things that should never sit in a browser's storage or be repeated back: codes, card, phone and ID numbers. */
export const tooPrivate = (text: string) => /\b(pass(word|code)|pin (code|number)|social security|ssn|cvv|credit card|debit card|bank account)\b/i.test(text) || /\d{7,}/.test(text.replace(/[\s().-]/g, ""));
export function remember(text: string, replaces = ""): Fact {
  const words = line(text, LONGEST); if (!mem.on) throw new Error("Memory is turned off. The fan can turn it on in Make it yours."); if (words.length < 3) throw new Error("Say what to remember."); if (tooPrivate(words)) throw new Error("That's too private to keep. Tell the fan you didn't save it.");
  const same = mem.facts.find(f => f.text.toLowerCase() === words.toLowerCase()); if (same) return same;
  const used = mem.facts.map(f => Number(f.id.slice(1)) || 0), fact = { id: `m${Math.max(0, ...used) + 1}`, text: words, at: new Date().toISOString().slice(0, 10) };
  keep({ ...mem, facts: [...mem.facts.filter(f => f.id !== replaces), fact].slice(-MOST) }); return fact;
}
export function callThem(name: string) { if (!mem.on) throw new Error("Memory is turned off."); const n = line(name, 30).replace(/[^\p{L}\p{M}' .-]/gu, "").trim(); if (!n) throw new Error("That isn't a name I can use."); keep({ ...mem, name: n }); return n; }
export function forget(id: string) { const had = mem.facts.find(f => f.id === id); if (had) keep({ ...mem, facts: mem.facts.filter(f => f.id !== id) }); return had ?? null; }
export const forgetName = () => keep({ ...mem, name: "" });
let wipes = 0;
/** How often everything was forgotten this visit, so the open conversation isn't saved straight back. */
export const wipeCount = () => wipes;
export const forgetAll = () => { wipes++; keep({ ...EMPTY, on: mem.on }); };
/** Off means nothing is read, used or added. What was already saved stays until the fan removes it. */
export const setMemory = (on: boolean) => keep({ ...mem, on, ...(on ? {} : { chat: [], chatAt: "" }) });
export function keepChat(turns: { ask: string; say: string }[]) { if (mem.on) keep({ ...mem, chat: turns.filter(t => t.say && !tooPrivate(t.ask)).slice(-6).map(t => ({ ask: line(t.ask, 400), say: line(t.say, 600) })), chatAt: turns.length ? new Date().toISOString() : "" }); }

/** Memory asked for in plain words, so it works even while the language model is off. Null when the words are about something else. */
export function memoryCommand(text: string): string | null {
  const t = text.trim().replace(/[.!]+$/, "");
  try {
    let m = t.match(/^(?:hi,? |hey,? )?(?:my name is|call me|my name's) ([\p{L}' -]{1,30})$/iu); if (m) return `Nice to meet you, ${callThem(m[1]!)}. I'll remember that.`;
    if (/^(please )?(forget (everything|it all|all of it)|clear your memory|erase your memory)/i.test(t)) { forgetAll(); return "Done. I've forgotten everything you told me."; }
    if (/\bwhat (do|did) you (remember|know) about me\b/i.test(t)) return !mem.on ? "My memory is off right now." : mem.facts.length || mem.name ? `Here's what I've got: ${[...(mem.name ? [`your name is ${mem.name}`] : []), ...mem.facts.slice(-6).map(f => f.text)].join("; ")}.` : "Nothing yet. Tell me something worth remembering.";
    m = t.match(/^(?:please )?remember (?:that )?(.+)$/i); if (m) { remember(m[1]!); return "Got it. I'll remember that."; }
  } catch (e) { return tooPrivate(t) ? "That's too private for me to keep, so I didn't save it." : e instanceof Error && /off/.test(e.message) ? "My memory is off. You can turn it on in your settings here." : "I couldn't save that."; }
  return null;
}
