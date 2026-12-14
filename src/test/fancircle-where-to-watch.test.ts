import { describe, expect, it } from "vitest";
import { HOST_MEMBERSHIP, REQUEST_LABEL, isConfirmedReservation, partySpots, venueStanding, venuesFor, watchGames, type Venue } from "@/lib/fancircle/whereToWatch";
import type { ScoreGame } from "@/lib/fancircle/scores";

const venue = (id: string, extra: Partial<Venue> = {}): Venue => ({ id, name: id, address: "", kind: "Sports bar", location: null, rating: null, ratingCount: null, openNow: null, mapsUrl: null, photo: null, photoCredit: null, ...extra });
const game = (id: string, home: string, away: string, league: ScoreGame["league"]): ScoreGame => ({ id, eventId: id, league, state: "pre", detail: "", date: `2026-12-1${id}T00:00Z`, home: { abbr: "H", name: home, score: "0" }, away: { abbr: "A", name: away, score: "0" } });

describe("Where to Watch rules", () => {
  it("counts spots from the seats the venue confirmed, not the room size", () => {
    expect(partySpots(45, 32)).toEqual({ attending: 32, left: 13, label: "32 attending · 13 spots left" });
    expect(partySpots(45, 44).label).toBe("44 attending · 1 spot left");
    expect(partySpots(45, 60)).toMatchObject({ attending: 45, left: 0 });
  });
  it("never treats a sports bar as showing a game until the venue confirms it", () => {
    const bars = [venue("a"), venue("b", { openNow: true })];
    expect(venueStanding("a")).toBe("listed");
    expect(venuesFor(bars, "For You", null, null).items).toHaveLength(2);
    expect(venuesFor(bars, "Game Confirmed", null, null).items).toEqual([]);
    expect(venuesFor(bars, "For You", "NFL:1", null).items).toEqual([]);
    const confirmed = [{ venueId: "a", gameKey: "NFL:1", audio: true, partner: false }];
    expect(venuesFor(bars, "For You", "NFL:1", null, confirmed).items.map(v => v.id)).toEqual(["a"]);
    expect(venuesFor(bars, "For You", "NFL:2", null, confirmed).items).toEqual([]);
    expect(venueStanding("a", confirmed)).toBe("confirmed");
    expect(venuesFor(bars, "Open Now", null, null).items.map(v => v.id)).toEqual(["b"]);
  });
  it("sorts Near Me by distance only when the fan's location is on", () => {
    const bars = [venue("far", { location: { lat: 42.5, lng: -87.6 } }), venue("near", { location: { lat: 41.89, lng: -87.63 } })];
    expect(venuesFor(bars, "Near Me", null, { lat: 41.88, lng: -87.63 }).items.map(v => v.id)).toEqual(["near", "far"]);
    expect(venuesFor(bars, "Near Me", null, null).items.map(v => v.id)).toEqual(["far", "near"]);
  });
  it("never shows a pending request as a confirmed reservation", () => {
    expect(REQUEST_LABEL.pending_venue).toBe("Pending");
    expect(REQUEST_LABEL.changes_proposed).toBe("Changes Requested");
    expect(isConfirmedReservation("pending_venue")).toBe(false);
    expect(isConfirmedReservation("changes_proposed")).toBe(false);
    expect(isConfirmedReservation("venue_confirmed")).toBe(true);
  });
  it("puts the fan's teams first in the game rail", () => {
    const games = [game("1", "Boston Celtics", "Miami Heat", "NBA"), game("2", "Dallas Cowboys", "Philadelphia Eagles", "NFL")];
    expect(watchGames(games, ["Dallas Cowboys"], ["NBA"]).map(g => g.id)).toEqual(["2", "1"]);
  });
  it("keeps the proposed $40 Host membership switched off", () => {
    expect(HOST_MEMBERSHIP).toEqual({ price: 40, period: "year", active: false });
  });
});
