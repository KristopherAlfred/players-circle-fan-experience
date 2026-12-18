import { describe, expect, it } from "vitest";
import { HOST_MEMBERSHIP, REQUEST_LABEL, nearbyVenues, milesBetween, isConfirmedReservation, partySpots, venueStanding, venuesFor, watchGames, type Venue } from "@/lib/fancircle/whereToWatch";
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
    expect(venuesFor(bars, "Game Confirmed", "NFL:1", null).items).toEqual([]);
    const confirmed = [{ venueId: "a", gameKey: "NFL:1", audio: true, partner: false }];
    expect(venuesFor(bars, "Game Confirmed", "NFL:1", null, confirmed).items.map(v => v.id)).toEqual(["a"]);
    expect(venuesFor(bars, "Game Confirmed", "NFL:2", null, confirmed).items).toEqual([]);
    expect(venueStanding("a", confirmed)).toBe("confirmed");
    expect(venuesFor(bars, "Open Now", null, null).items.map(v => v.id)).toEqual(["b"]);
  });
  it("still lists restaurants when a game is picked, confirmed venues first and counted separately", () => {
    const bars = [venue("a"), venue("b")];
    expect(venuesFor(bars, "For You", "NFL:1", null)).toMatchObject({ confirmed: 0, confirmedOnly: false });
    expect(venuesFor(bars, "For You", "NFL:1", null).items.map(v => v.id)).toEqual(["a", "b"]);
    const confirmed = [{ venueId: "b", gameKey: "NFL:1", audio: true, partner: false }];
    const picked = venuesFor(bars, "For You", "NFL:1", null, confirmed);
    expect(picked.items.map(v => v.id)).toEqual(["b", "a"]);
    expect(picked.confirmed).toBe(1);
    expect(venuesFor(bars, "For You", "NFL:2", null, confirmed).confirmed).toBe(0);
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

describe("restaurant rankings", () => {
  it("ranks by Google rating steadied by the number of reviews", async () => {
    const { rankVenues } = await import("@/lib/fancircle/whereToWatch");
    const ranked = rankVenues([venue("few", { rating: 4.9, ratingCount: 12 }), venue("many", { rating: 4.6, ratingCount: 2072 }), venue("low", { rating: 3.9, ratingCount: 900 })]);
    expect(ranked.map(r => [r.venue.id, r.rank])).toEqual([["many", 1], ["few", 2], ["low", 3]]);
  });
  it("lists a place without a Google rating last and unranked", async () => {
    const { rankVenues } = await import("@/lib/fancircle/whereToWatch");
    const ranked = rankVenues([venue("none"), venue("rated", { rating: 4.2, ratingCount: 40 })]);
    expect(ranked.map(r => [r.venue.id, r.rank, r.score === null])).toEqual([["rated", 1, false], ["none", null, true]]);
  });
  it("shortens review counts for the score badge", async () => {
    const { compactCount } = await import("@/lib/fancircle/whereToWatch");
    expect([compactCount(850), compactCount(2072), compactCount(7400)]).toEqual(["850", "2k", "7k"]);
  });
});

describe("nearby restaurant directory", () => {
  const center = { lat: 41.88, lng: -87.63 };
  it("keeps only places within the selected radius, including the boundary", () => {
    const near = venue("near", { location: { lat: 41.89, lng: -87.63 } });
    const far = venue("far", { location: { lat: 42.5, lng: -87.63 } });
    expect(nearbyVenues([near, far, venue("unknown")], center, 10).map(v => v.id)).toEqual(["near"]);
    expect(nearbyVenues([near], center, milesBetween(center, near.location!))).toEqual([near]);
    expect(nearbyVenues([near, far], center, 50)).toHaveLength(2);
  });
  it("puts closest first regardless of ratings or deal eligibility", () => {
    const near = venue("near", { location: { lat: 41.89, lng: -87.63 }, rating: null });
    const farther = venue("farther", { location: { lat: 41.95, lng: -87.63 }, rating: 5, ratingCount: 5000 });
    expect(nearbyVenues([farther, near], center, 10).map(v => v.id)).toEqual(["near", "farther"]);
  });
  it("never claims nearby places without a center or valid radius", () => {
    const v = venue("a", { location: center });
    expect(nearbyVenues([v], null, 10)).toEqual([]);
    expect(nearbyVenues([v], center, 0)).toEqual([]);
    expect(nearbyVenues([v], center, NaN)).toEqual([]);
  });
});
