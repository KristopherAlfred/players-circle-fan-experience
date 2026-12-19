import { useSyncExternalStore } from "react";

import { GAME_DAY, type GameDayIdea } from "./content";

export type GameDayMode = "going" | "watching";
export const PHASES = ["before", "during", "after"] as const;
export const PHASE_LABEL = GAME_DAY.labels;

/**
 * The website's sample listings around one game, with this game's teams and town filled in.
 * No venue, time, price or availability is invented, and a finished game has nothing left to plan.
 */
export function gameDayIdeas(game: { league: string; state: string; home: string; away: string; city?: string }, mode: GameDayMode): GameDayIdea[] {
  if (game.state === "post") return [];
  const town = game.city || `${game.home} country`;
  const fill = (text: string) => text.replaceAll("{home}", game.home).replaceAll("{away}", game.away).replaceAll("{town}", town);
  const list = mode === "watching" ? GAME_DAY.watching : GAME_DAY.tailgateLeagues.includes(game.league) ? GAME_DAY.tailgate : GAME_DAY.going;
  return list.map((i) => ({ ...i, title: fill(i.title), note: fill(i.note) }));
}

/** Map directions for a venue, from the venue name and city the scores feed reports; null without a venue. */
export function venueDirections(venue?: string, city?: string): string | null {
  if (!venue) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([venue, city].filter(Boolean).join(", "))}`;
}

/* The fan's own game plan and pop-up alerts: this visit only, never sent anywhere and never a booking. */
export type Plan = { saved: Record<string, string[]>; alerts: string[] };
let plan: Plan = { saved: {}, alerts: [] };
const listeners = new Set<() => void>();
const emit = (next: Plan) => {
  plan = next;
  listeners.forEach((fn) => fn());
};
export function toggleIdea(state: Plan, gameId: string, ideaId: string): Plan {
  const mine = state.saved[gameId] ?? [];
  return { ...state, saved: { ...state.saved, [gameId]: mine.includes(ideaId) ? mine.filter((id) => id !== ideaId) : [...mine, ideaId] } };
}
export function toggleAlert(state: Plan, gameId: string): Plan {
  return { ...state, alerts: state.alerts.includes(gameId) ? state.alerts.filter((id) => id !== gameId) : [...state.alerts, gameId] };
}
export const saveIdea = (gameId: string, ideaId: string) => emit(toggleIdea(plan, gameId, ideaId));
export const switchAlert = (gameId: string) => emit(toggleAlert(plan, gameId));
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
const read = () => plan;
export const useGamePlan = () => useSyncExternalStore(subscribe, read, read);
