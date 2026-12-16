import { describe, expect, it } from "vitest";
import { DISCOVER_CATEGORIES, circlesNear, featuredNear, nearFirst, readCategory, discoverSections, ticketGames, upcomingEvents, watchPartiesNear } from "@/lib/fancircle/discoverHome";
import { NO_INTERESTS } from "@/lib/fancircle/fanInterests";
import type { ScoreGame } from "@/lib/fancircle/scores";

const input = (city: string, extra = {}) => ({ city, query: "", today: "", teamNames: [] as string[], interests: NO_INTERESTS, ...extra });
const game = (id: string, home: string, away: string, league: ScoreGame["league"], date: string): ScoreGame => ({ id, eventId: id, league, state: "pre", detail: "", date, home: { abbr: "H", name: home, score: "0" }, away: { abbr: "A", name: away, score: "0" } });

describe("Discover page sections", () => {
  it("never calls another city's events local", () => {
    expect(nearFirst([{ c: "Dallas, TX" }, { c: "Chicago, IL" }], "Chicago", x => x.c)).toEqual({ items: [{ c: "Chicago, IL" }], local: true });
    expect(nearFirst([{ c: "Dallas, TX" }], "Chicago", x => x.c).local).toBe(false);
    const chicago = watchPartiesNear(input("Chicago"));
    expect(chicago.local).toBe(true);
    expect(chicago.items.every(c => c.party.city.startsWith("Chicago"))).toBe(true);
    expect(watchPartiesNear(input("Nowhere")).local).toBe(false);
  });
  it("lists every city's watch parties on the Watch Parties page, the fan's city first, with joint parties naming both teams", () => {
    const all = watchPartiesNear(input("Chicago", { today: "2026-12-14" }), 60, true).items;
    const cities = all.map(c => c.party.city.startsWith("Chicago"));
    expect(cities[0]).toBe(true);
    expect(cities.includes(false)).toBe(true);
    expect(cities.lastIndexOf(true)).toBeLessThan(cities.indexOf(false));
    const joint = all.filter(c => c.party.withTeam);
    expect(joint.length).toBeGreaterThanOrEqual(3);
    expect(joint.every(c => c.party.withLogo && c.event.teams.length === 2)).toBe(true);
    expect(watchPartiesNear(input("Chicago", { teamNames: ["Green Bay Packers"], today: "2026-12-14" })).items[0]?.party.id).toBe("preview-joint-bears-packers");
  });
  it("keeps athlete and Players Circle experiences out of Upcoming Events", () => {
    for (const city of ["Chicago", "Dallas", "Nowhere"]) {
      const events = upcomingEvents(input(city)).items;
      expect(events.every(e => e.kind === "community" && e.category !== "Watch Party")).toBe(true);
    }
    expect(upcomingEvents(input("Chicago")).items.length).toBeGreaterThan(0);
  });
  it("puts the fan's teams first", () => {
    expect(watchPartiesNear(input("Chicago", { teamNames: ["Detroit Lions"] })).items[0]?.party.team).toBe("Detroit Lions");
    expect(featuredNear(input("Chicago", { teamNames: ["Chicago Cubs"] })).items[0]?.teams).toContain("Chicago Cubs");
    expect(circlesNear({ city: "Chicago", query: "", teamNames: ["Chicago Sky"] }).items[0]?.name).toBe("Chicago Sky");
    expect(circlesNear({ city: "Chicago", query: "", teamNames: [] }).items.every(t => t.place.startsWith("Chicago"))).toBe(true);
  });
  it("hides sample dates that have passed", () => {
    const later = watchPartiesNear(input("Chicago", { today: "2026-12-14" })).items;
    expect(later.every(c => !c.event.date || c.event.date >= "2026-12-14")).toBe(true);
  });
  it("orders ticket games by the fan's city, then teams, then leagues", () => {
    const games = [game("1", "Boston Celtics", "Miami Heat", "NBA", "2026-12-15T00:00Z"), game("2", "Dallas Cowboys", "Philadelphia Eagles", "NFL", "2026-12-16T00:00Z"), game("3", "Chicago Bulls", "Atlanta Hawks", "NBA", "2026-12-17T00:00Z")];
    const cards = ticketGames(games, "Chicago", ["Dallas Cowboys"], ["NBA"]);
    expect(cards.map(c => c.game.id)).toEqual(["3", "2", "1"]);
    expect(cards[0]).toMatchObject({ local: true, venue: "United Center" });
    expect(cards[1]?.local).toBe(false);
    expect(ticketGames([{ ...game("4", "Chicago Bulls", "Miami Heat", "NBA", "2026-12-15T00:00Z"), state: "post" }], "Chicago", [], [])).toEqual([]);
  });
  it("draws every section under All, drops Featured under Near You, and leaves the page categories to their own pages", () => {
    expect(discoverSections("All")).toEqual(["featured", "deals", "circles", "tickets", "watch", "restaurants", "events"]);
    expect(discoverSections("Near You")).not.toContain("featured");
    expect(discoverSections("Near You")).toHaveLength(6);
    expect(discoverSections("Watch Parties")).toEqual(["watch"]);
    expect(discoverSections("Events")).toEqual(["events"]);
    for (const page of ["Circles", "Where to Watch", "Tickets", "More"] as const) expect(discoverSections(page)).toEqual([]);
    expect(readCategory("Near You")).toBe("Near You");
    expect(readCategory("nope")).toBe("All");
    expect(DISCOVER_CATEGORIES[1]).toBe("Where to Watch");
    expect(readCategory("Restaurants & Bars")).toBe("Where to Watch");
  });
  it("never features athlete or Players Circle exclusives", () => {
    const items = featuredNear(input("Chicago"), 50).items;
    expect(items.length).toBeGreaterThan(0);
    expect(items.every(e => e.kind !== "premium")).toBe(true);
  });
  it("features only the selected city, with no other-city fallback", () => {
    const chicago = featuredNear(input("Chicago", { today: "2026-12-14" }), 50);
    expect(chicago.local).toBe(true);
    expect(chicago.items.length).toBeGreaterThan(0);
    expect(chicago.items.every(event => event.city === "Chicago")).toBe(true);
    expect(featuredNear(input("Waco", { today: "2026-12-14" }), 50)).toEqual({ local: false, items: [] });
    expect(featuredNear(input("Kansas City", { today: "2026-12-14" }), 50).items.every(event => event.city === "Kansas City")).toBe(true);
  });
  it("includes the expanded Chicago collection with unique IDs and individual photos", () => {
    const added = ["preview-bears-coat-drive", "preview-cubs-cinema-night", "preview-white-sox-supper", "preview-bulls-bowling-bash", "preview-blackhawks-classic-screening", "preview-sky-wellness-morning", "preview-fire-matchday-breakfast", "preview-bears-new-year-tailgate"];
    const items = upcomingEvents(input("Chicago", { today: "2026-12-14" }), 40).items.filter(event => added.includes(event.id));
    expect(items.map(event => event.id)).toEqual(added);
    expect(new Set(items.map(event => event.image)).size).toBe(added.length);
    expect(items.every(event => event.kind === "community" && event.image.length > 0)).toBe(true);
  });
});
