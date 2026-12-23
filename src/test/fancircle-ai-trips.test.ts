import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("@/lib/fancircle/ai/brain.functions", () => ({ aiStep: vi.fn() }));
import { DEFAULT_PREFS } from "@/lib/fancircle/ai/companion";
import type { GameFacts } from "@/lib/fancircle/ai/insight";
import { TOOLS, useTool as runTool, type Hands } from "@/lib/fancircle/ai/tools";
import { bookingUrl, dropTrip, markBooked, planTrip, readTrips, saveTrip, savedTrips, stepsOf } from "@/lib/fancircle/ai/trips";
import type { Block, Services } from "@/lib/fancircle/ai/types";
import type { ScoreGame } from "@/lib/fancircle/scores";
import type { Venue } from "@/lib/fancircle/whereToWatch";

const facts: GameFacts = { title: "New York Knicks at Chicago Bulls", home: "Chicago Bulls", away: "New York Knicks", date: "2027-01-10T01:00:00Z", venue: "United Center", city: "Chicago, IL", state: "pre", detail: "", score: "", periods: [], leaders: [] };
const spot = (id: string, over: Partial<Venue> = {}): Venue => ({ id, name: id, address: "1 St", kind: "Pizza", location: { lat: 41.9, lng: -87.6 }, rating: 4.5, ratingCount: 900, openNow: true, mapsUrl: null, photo: null, photoCredit: null, ...over });
let shown: Block[] = [];
const places = vi.fn(async () => ({ ok: true, venues: [spot("Good"), spot("Best", { rating: 4.9 })] })), day = vi.fn(async (_: string): Promise<ScoreGame[]> => []);
const hands = (over: Partial<Services> = {}, rsvps = {}): Hands => ({ services: { now: Date.parse("2026-12-23T17:00:00Z"), fan: { city: "Dallas", teams: [], leagues: [] }, scores: async () => [], upcoming: async () => [], schedule: async () => [
  { id: "1", date: "2026-12-28T01:00:00Z", opponent: "Heat", home: true, state: "pre" }, { id: "2", date: "2027-01-10T01:00:00Z", opponent: "Knicks", home: true, state: "pre" }, { id: "3", date: "2027-01-12T01:00:00Z", opponent: "Knicks", home: false, state: "pre" }, { id: "0", date: "2026-11-02T01:00:00Z", opponent: "Knicks", home: true, state: "post", result: "W 101-99" }],
  venues: async () => ({ ok: false, venues: [] }), circles: () => [], places, canPlace: async () => true, here: () => null, day, standings: async () => [], news: async () => [], injuries: async () => null, game: async () => facts, ...over },
  prefs: DEFAULT_PREFS, mine: { joined: [], followed: [], rsvps, events: [] }, show: b => { shown.push(...b); }, doing: vi.fn(), setPrefs: vi.fn(), move: vi.fn(), toggleCircle: vi.fn(), toggleTeam: vi.fn(), setCity: vi.fn(), open: vi.fn() });
const ids = (out: unknown) => (out as { shown: { id: string }[] }).shown.map(x => x.id);
beforeEach(() => { shown = []; places.mockClear(); day.mockClear(); savedTrips().forEach(t => dropTrip(t.id)); });

describe("finding games", () => {
  it("searches a season by month, home games, opponent and where it's played", async () => {
    expect(ids(await runTool("get_games", { team: "Chicago Bulls", from: "2027-01-01", to: "2027-01-31", home_only: true }, hands()))).toEqual(["NBA/2"]);
    expect(ids(await runTool("get_games", { team: "Chicago Bulls", opponent: "New York Knicks" }, hands()))).toEqual(["NBA/0", "NBA/2", "NBA/3"]);
    expect(ids(await runTool("get_games", { team: "Chicago Bulls", city: "New York" }, hands()))).toEqual(["NBA/3"]);
    await expect(runTool("get_games", { team: "Chicago Bulls", from: "January" }, hands())).rejects.toThrow("YYYY-MM-DD");
  });
  it("reads a city's games day by day, ten days at most", async () => {
    const g = (id: string, city: string): ScoreGame => ({ id, eventId: id, league: "NBA", state: "pre", detail: "", date: "2026-12-26T01:00:00Z", city, home: { abbr: "A", name: "A", score: "" }, away: { abbr: "B", name: "B", score: "" } });
    day.mockResolvedValue([g("5", "Chicago, IL"), g("6", "Dallas, TX")]);
    expect(ids(await runTool("get_games", { city: "Dallas", from: "2026-12-24", to: "2027-03-01" }, hands()))).toEqual(["NBA/6"]); expect(day).toHaveBeenCalledTimes(10);
  });
});
describe("places", () => {
  it("asks before using the fan's location, then searches around it", async () => {
    await runTool("find_places", { query: "wings", near_me: true }, hands()); expect(shown).toMatchObject([{ kind: "locate", then: "Find wings near me" }]); expect(places).not.toHaveBeenCalledWith(expect.objectContaining({ query: "wings" }));
    const out = await runTool("find_places", { query: "wings", near_me: true }, hands({ here: () => ({ lat: 41.88, lng: -87.63 }) })); expect(places).toHaveBeenCalledWith(expect.objectContaining({ query: "wings", near: { lat: 41.88, lng: -87.63 } })); expect(out).toMatchObject({ shown: [{ name: "Best", distance: "2.1 mi" }, { name: "Good" }] });
  });
  it("says so instead of naming places when search isn't connected", async () => { expect(JSON.stringify(await runTool("find_places", { city: "Dallas" }, hands({ places: async () => ({ ok: false, venues: [] }) })))).toContain("isn't connected"); expect(shown).toMatchObject([{ kind: "handoff", site: "Google Maps" }]); });
});
describe("trips", () => {
  it("works out nights from where the fan lives and books nothing itself", async () => {
    const out = JSON.stringify(await runTool("plan_trip", { game_id: "NBA/2", food: "pizza" }, hands())); expect(out).toContain("Nothing is booked");
    const block = shown[0] as Extract<Block, { kind: "trip" }>; expect(block.trip).toMatchObject({ nights: 1, checkIn: "2027-01-09", checkOut: "2027-01-10", day: "2027-01-09", from: "Dallas" }); expect(block.food[0]!.name).toBe("Best"); expect(savedTrips()).toEqual([]);
    expect(planTrip("NBA/2", facts, { from: "Chicago", nights: null, people: null })!.nights).toBe(0);
    await expect(runTool("plan_trip", { game_id: "NBA/2" }, hands({ game: async () => ({ ...facts, state: "post" }) }))).rejects.toThrow("already started");
  });
  it("sends the fan to the right site for each step", () => {
    const t = planTrip("NBA/2", facts, { from: "Dallas", nights: 2, people: 2 })!; expect(t).toMatchObject({ checkIn: "2027-01-08", checkOut: "2027-01-10" }); expect(stepsOf(t)).toEqual(["tickets", "travel", "stay", "food"]);
    expect(stepsOf({ ...t, nights: 0 })).toEqual(["tickets", "travel", "food"]); expect(["tickets", "travel", "stay", "food"].map(s => new URL(bookingUrl(t, s as "tickets").url).host)).toEqual(["seatgeek.com", "www.google.com", "www.google.com", "www.google.com"]); expect(bookingUrl({ ...t, from: "Chicago" }, "travel").site).toBe("Google Maps");
  });
  it("remembers what's booked and lists plans with RSVPs", async () => {
    saveTrip(planTrip("NBA/2", facts, { from: "Dallas", nights: 1, people: 2 })!); markBooked("NBA/2", "tickets");
    expect(await runTool("my_fancircle", { show: true }, hands({}, { nope: "going" }))).toMatchObject({ trips: [{ booked: ["tickets"], still_to_book: ["travel", "stay", "food"] }], rsvps: [{ id: "nope", status: "going" }] }); expect(shown).toMatchObject([{ kind: "plans" }]);
    expect(readTrips(JSON.stringify(savedTrips()), "2027-02-01")).toEqual([]); expect(readTrips("{oops")).toEqual([]);
  });
  it("keeps every tool name unique", () => { expect(new Set(TOOLS.map(t => t.name)).size).toBe(TOOLS.length); });
});
