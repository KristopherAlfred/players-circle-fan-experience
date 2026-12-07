import { useSyncExternalStore } from "react";
import type { ScoreLeague } from "./scores";

/** How the fan is taking in this game: at the stadium, or with other fans somewhere else. */
export type GameDayMode = "going" | "watching";
export type GameDayPhase = "before" | "during" | "after";
export type GameDayIdea = {
  id: string;
  phase: GameDayPhase;
  kind: "tailgate" | "special" | "players" | "party" | "meetup" | "family" | "watch-party" | "perk";
  title: string;
  note: string;
  /** Players Circle members only; always opens the unlock page, never the event itself. */
  premium: boolean;
};
export type GameDayInput = { league: ScoreLeague; state: string; home: string; away: string; city?: string };

const TAILGATE_LEAGUES: ScoreLeague[] = ["CFB", "NFL"];
export const PHASE_LABEL: Record<GameDayPhase, string> = { before: "Before the game", during: "During the game", after: "After the game" };

/**
 * The kinds of events FanCircle lists around one game. These are sample listings that show what will
 * appear once hosts and venues post through the company backend: no venue, time, price or availability is invented.
 * A finished game has nothing left to plan, so it returns none.
 */
export function gameDayIdeas(game: GameDayInput, mode: GameDayMode): GameDayIdea[] {
  if (game.state === "post") return [];
  const town = game.city || `${game.home} country`;
  const idea = (phase: GameDayPhase, kind: GameDayIdea["kind"], title: string, note: string, premium = false): GameDayIdea =>
    ({ id: `${phase}-${kind}-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, phase, kind, title, note, premium });
  if (mode === "watching") return [
    idea("before", "special", "Game-day food and drink specials", "Restaurants and bars showing the game post their deals here."),
    idea("during", "watch-party", `${game.away} and ${game.home} watch parties`, "Fan-hosted parties with the game sound on, wherever you live."),
    idea("during", "meetup", "Watch with your circle", "Join the live circle chat and battle the other side while it's on."),
    idea("after", "party", "Postgame hangouts", "Where fans stay to celebrate, or recover, after the final whistle."),
  ];
  const tailgate = TAILGATE_LEAGUES.includes(game.league);
  return [
    idea("before", "tailgate", tailgate ? `${game.home} tailgates open to visitors` : "Pregame fan meetups", tailgate ? "Fan-run tailgates that welcome first-timers and visiting families." : `Where fans gather near the venue before doors open in ${town}.`),
    idea("before", "family", "First visit? Meet local fans", `${game.home} fans share where to park, what to eat and what not to miss.`),
    idea("before", "players", "Team arrival and fan walk", "Watch the players arrive and walk in. Free, and easy to miss if nobody tells you."),
    idea("before", "special", "Ticket-holder specials", `Show your ticket at places in ${town} for game-day deals.`),
    idea("during", "meetup", `${game.away} fans section meetup`, "Find the other visiting fans and sit, stand and sing together."),
    idea("after", "players", "Meet the players after the game", "Player meet-and-greets and signings for Players Circle members.", true),
    idea("after", "party", "After parties and pop-ups", "Parties that get announced late, often the same day, by teams, venues and brands."),
    idea("after", "perk", "Postgame perks", "Late kitchens, rides and next-morning brunch deals for travelling fans."),
  ];
}

/** Map directions for a venue, built from the venue name and city the scores feed reports; null without a venue. */
export function venueDirections(venue?: string, city?: string): string | null {
  if (!venue) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([venue, city].filter(Boolean).join(", "))}`;
}

/* The fan's own game plan and pop-up alerts: this visit only, never sent anywhere and never a booking. */
type PlanState = { saved: Record<string, string[]>; alerts: string[] };
let plan: PlanState = { saved: {}, alerts: [] };
const listeners = new Set<() => void>();
const emit = (next: PlanState) => { plan = next; listeners.forEach(fn => fn()); };
export function toggleSaved(state: PlanState, gameId: string, ideaId: string): PlanState {
  const mine = state.saved[gameId] ?? [];
  return { ...state, saved: { ...state.saved, [gameId]: mine.includes(ideaId) ? mine.filter(id => id !== ideaId) : [...mine, ideaId] } };
}
export function toggleAlert(state: PlanState, gameId: string): PlanState {
  return { ...state, alerts: state.alerts.includes(gameId) ? state.alerts.filter(id => id !== gameId) : [...state.alerts, gameId] };
}
export const saveIdea = (gameId: string, ideaId: string) => emit(toggleSaved(plan, gameId, ideaId));
export const switchAlert = (gameId: string) => emit(toggleAlert(plan, gameId));
export function useGamePlan(): PlanState {
  return useSyncExternalStore(fn => { listeners.add(fn); return () => { listeners.delete(fn); }; }, () => plan, () => plan);
}
