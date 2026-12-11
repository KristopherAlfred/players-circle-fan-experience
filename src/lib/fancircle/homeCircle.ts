// "Verified fans only" preview (owner request, Dec 11; may be temporary): a fan belongs to one team circle in total and sees
// only that circle's feed and events. Kept on this device only; it is a presentation state and never a real verification.
import { useSyncExternalStore } from "react";
import { COMMUNITY_TEAM_IDS, eventsForTeams, type TeamCommunity } from "./teamContent";
import { teamById } from "./teamCatalog";
import { teamDiscoveryEvent } from "./teamMedia";
import type { DiscoveryEvent } from "./eventDiscovery";

/** The one switch for this preview: false restores open circles everywhere. */
export const VERIFIED_CIRCLES_ONLY: boolean = true;

const KEY = "fancircle-home-circle";
const listeners = new Set<() => void>();
const read = (): string | null => {
  if (!VERIFIED_CIRCLES_ONLY) return null;
  try { const id = window.localStorage.getItem(KEY); return id && teamById(id) ? id : null; } catch { return null; }
};
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
/** The team whose circle this fan is verified in, or null. */
export function useHomeCircle(): string | null { return useSyncExternalStore(subscribe, read, () => null); }
export function setHomeCircle(teamId: string | null) {
  try { if (teamId) window.localStorage.setItem(KEY, teamId); else window.localStorage.removeItem(KEY); } catch { /* private mode: stays unset */ }
  listeners.forEach(fn => fn());
}

export const mainCircleId = (teamId: string) => `fan-circle-${teamId}`;
/** Teams a circle belongs to; empty for general groups. */
export function circleTeams(circleId: string, created: TeamCommunity[] = []): string[] {
  if (circleId.startsWith("fan-circle-")) return [circleId.slice("fan-circle-".length)];
  return created.find(c => c.id === circleId)?.teamIds ?? COMMUNITY_TEAM_IDS[circleId] ?? [];
}

/** `verify`: no circle yet, joining starts verification. `home`: the fan's own circle. `open`: another community of their team. `locked`: everything else. */
export type CircleAccess = "open" | "verify" | "home" | "locked";
export function teamAccessFor(home: string | null, teamId: string): CircleAccess {
  return !home ? "verify" : teamId === home ? "home" : "locked";
}
export function circleAccessFor(home: string | null, circleId: string, created: TeamCommunity[] = []): CircleAccess {
  if (!home) return "verify";
  if (circleId === mainCircleId(home)) return "home";
  return circleTeams(circleId, created).includes(home) ? "open" : "locked";
}
/** The only events a verified fan sees: their team's own preview event first, then catalog events tied to the team. */
export function homeCircleEvents(home: string): DiscoveryEvent[] {
  const team = teamById(home);
  if (!team) return [];
  const primary = teamDiscoveryEvent(team);
  return [primary, ...eventsForTeams([home]).filter(event => event.id !== primary.id)];
}
/** Narrows any list of events to the fan's own circle (owner request: a verified fan sees no other event anywhere); unchanged for a fan with no circle. */
export function onlyHomeCircle<T extends { id: string }>(home: string | null, events: T[]): T[] {
  if (!home) return events;
  const ids = new Set(homeCircleEvents(home).map(event => event.id));
  return events.filter(event => ids.has(event.id));
}
