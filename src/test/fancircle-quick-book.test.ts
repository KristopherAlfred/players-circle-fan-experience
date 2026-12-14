import { describe, expect, it } from "vitest";
import { acceptsRsvp } from "@/lib/fancircle/contracts";
import { PREVIEW_BOOKING } from "@/lib/fancircle/previewFixtures";
import { arrivalTime, bookingDays, confirmQuickBooking, dayKey, readBookMode, slotLabel, tableTimes, TABLE_SLOTS } from "@/lib/fancircle/quickBook";

describe("tap-through booking", () => {
  it("defaults to hosting a watch party", () => {
    expect(readBookMode("table")).toBe("table");
    expect(readBookMode("anything")).toBe("party");
  });
  it("offers today first, then tomorrow", () => {
    const days = bookingDays(new Date(2026, 11, 14, 9));
    expect(days.map(d => d.top).slice(0, 2)).toEqual(["Today", "Tomorrow"]);
    expect(days[0]?.key).toBe("2026-12-14");
    expect(days).toHaveLength(7);
  });
  it("hides times that have passed or start within 30 minutes today", () => {
    const now = new Date(2026, 11, 14, 17, 15);
    expect(tableTimes(dayKey(now), now).map(slotLabel)).toEqual(["6:00 PM", "6:30 PM", "7:00 PM", "7:30 PM", "8:00 PM", "8:30 PM"]);
    expect(tableTimes("2026-12-15", now)).toEqual(TABLE_SLOTS);
  });
  it("labels morning and evening times", () => {
    expect(slotLabel(690)).toBe("11:30 AM");
    expect(slotLabel(720)).toBe("12:00 PM");
  });
  it("counts arrival back from kickoff and never invents one", () => {
    expect(arrivalTime("2026-12-16T00:30Z", 60)).toBe("6:30 PM ET");
    expect(arrivalTime(undefined, 30)).toBeNull();
  });
  it("one confirm tap carries the fan's picks to a published preview", () => {
    const done = confirmQuickBooking({ ...PREVIEW_BOOKING, status: "declined" }, { venue: "Gaslight", game: "Bears vs Packers", guests: 12, sound: true });
    expect(done).toMatchObject({ status: "published", venueConfirmed: true, venue: "Gaslight", game: "Bears vs Packers", seats: 12, sound: "Game sound requested" });
    expect(acceptsRsvp(done)).toBe(true);
  });
});

import { firstOpenStep, searchGames } from "@/lib/fancircle/quickBook";
describe("game search while booking", () => {
  const g = (home: string, away: string, league: string) => ({ league, home: { name: home }, away: { name: away } });
  const games = [g("Dallas Cowboys", "Philadelphia Eagles", "NFL"), g("Miami Hurricanes", "Texas Tech Red Raiders", "CFB"), g("Miami Heat", "Dallas Mavericks", "NBA")];
  it("finds a game by team or league, every typed word must match", () => {
    expect(searchGames(games, "")).toHaveLength(3);
    expect(searchGames(games, "miami")).toHaveLength(2);
    expect(searchGames(games, "miami nba")).toEqual([games[2]]);
    expect(searchGames(games, "  COWBOYS ")).toEqual([games[0]]);
    expect(searchGames(games, "lakers")).toEqual([]);
  });
  it("starts at the first question a restaurant or game hasn't already answered", () => {
    expect(firstOpenStep(false, true)).toBe("place");
    expect(firstOpenStep(true, false)).toBe("game");
    expect(firstOpenStep(true, true)).toBe("guests");
  });
});
