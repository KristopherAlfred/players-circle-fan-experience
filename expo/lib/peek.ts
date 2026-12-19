import { useSyncExternalStore } from "react";

/** What a press-and-hold shows: the page the held button opens. */
export type Peek = {
  /** The page's path, such as "/team/chiefs" or "/discover?show=Watch%20Parties". */
  to: string;
  /** Does what a tap on the held button would have done. */
  open: () => void;
};

let current: Peek | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const read = () => current;

export function showPeek(peek: Peek) {
  current = peek;
  emit();
}
export function hidePeek() {
  if (!current) return;
  current = null;
  emit();
}
export const usePeek = () => useSyncExternalStore(subscribe, read, read);

export type Destination = string | { pathname: string; params?: Record<string, string | number | undefined> };

/** A destination written as one path: "[id]" blanks filled in, whatever is left over as the query. */
export function pathOf(to: Destination): string {
  if (typeof to === "string") return to;
  const rest: string[] = [];
  let path = to.pathname;
  for (const [key, value] of Object.entries(to.params ?? {})) {
    if (value === undefined) continue;
    const text = encodeURIComponent(String(value));
    if (path.includes(`[${key}]`)) path = path.replace(`[${key}]`, text);
    else rest.push(`${key}=${text}`);
  }
  return rest.length ? `${path}?${rest.join("&")}` : path;
}

/** The path a button opens, when its handler was made by `go()`. */
export function toOf(handler: unknown): string | undefined {
  const to = (handler as { to?: unknown } | null | undefined)?.to;
  return typeof to === "string" ? to : undefined;
}

export type Page = "discover" | "circles" | "players" | "profile" | "tickets" | "map" | "calendar" | "myDeals" | "team" | "event" | "deal" | "game" | "gameEvents";

const PLAIN: Record<string, Page> = { "/discover": "discover", "/circles": "circles", "/players": "players", "/profile": "profile", "/tickets": "tickets", "/map": "map", "/calendar": "calendar", "/my-deals": "myDeals" };
const WITH_ID: Record<string, Page> = { team: "team", event: "event", deal: "deal" };

const decode = (text: string) => {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
};

/** Which screen a path opens and with what, or null where a hold shows nothing: Home, the feed's reels, and anything outside the app. */
export function pageFor(to: string): { page: Page; params: Record<string, string> } | null {
  if (!to.startsWith("/")) return null;
  const [path, query = ""] = to.split("#")[0].split("?");
  const params: Record<string, string> = {};
  for (const pair of query.split("&")) {
    if (!pair) continue;
    const [key, value = ""] = pair.split("=");
    params[decode(key)] = decode(value.replace(/\+/g, " "));
  }
  const plain = PLAIN[path.replace(/\/$/, "")];
  if (plain) return { page: plain, params };
  const parts = path.split("/").filter(Boolean).map(decode);
  if (parts.length === 2 && WITH_ID[parts[0]]) return { page: WITH_ID[parts[0]], params: { ...params, id: parts[1] } };
  if (parts[0] === "game" && parts.length === 3) return { page: "game", params: { ...params, league: parts[1], id: parts[2] } };
  if (parts[0] === "game" && parts.length === 4 && parts[3] === "events") return { page: "gameEvents", params: { ...params, league: parts[1], id: parts[2] } };
  return null;
}
