import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("@/lib/fancircle/ai/brain.functions", () => ({ aiStep: vi.fn() }));
import { DEFAULT_PREFS, live } from "@/lib/fancircle/ai/companion";
import { answerLocally, FRESH, type Thread } from "@/lib/fancircle/ai/local";
import { forgetAll, memory, setMemory } from "@/lib/fancircle/ai/memory";
import type { Hands } from "@/lib/fancircle/ai/tools";
import type { Block, Services } from "@/lib/fancircle/ai/types";
import { findRange } from "@/lib/fancircle/ai/when";
import { fixWords } from "@/lib/fancircle/ai/words";
import type { ScoreGame } from "@/lib/fancircle/scores";
import { TEAM_PROFILES } from "@/lib/fancircle/teamCatalog";

const NOW = Date.parse("2026-12-23T17:00:00Z"); // A Wednesday.
const nick = (n: string) => n.split(" ").pop()!;
const game = (id: string, home: string, away: string, date: string, city: string, state = "pre"): ScoreGame => ({ id: `NBA-${id}`, eventId: id, league: "NBA", state, detail: state === "post" ? "Final" : "", date, venue: "Arena", city, home: { abbr: "H", name: home, score: "110" }, away: { abbr: "A", name: away, score: "101" } });
const ALL = [game("1", "Chicago Bulls", "Miami Heat", "2026-12-27T01:00:00Z", "Chicago, IL"), game("2", "Dallas Mavericks", "Chicago Bulls", "2026-12-29T01:00:00Z", "Dallas, TX"), game("3", "Chicago Bulls", "Boston Celtics", "2027-01-16T01:00:00Z", "Chicago, IL"), game("4", "Boston Celtics", "Chicago Bulls", "2027-01-20T01:00:00Z", "Boston, MA"), game("9", "Chicago Bulls", "Miami Heat", "2026-12-22T01:00:00Z", "Chicago, IL", "post"), game("5", "Dallas Mavericks", "Boston Celtics", "2026-12-25T01:00:00Z", "Dallas, TX")];
let shown: Block[] = [], opened = "";
const calls = { setCity: vi.fn(), setPrefs: vi.fn(), toggleTeam: vi.fn(), toggleCircle: vi.fn() };
const services = (over: Partial<Services> = {}): Services => ({ now: NOW, fan: { city: "Chicago", teams: ["Chicago Bulls"], leagues: ["NBA"] }, scores: async () => [], upcoming: async () => ALL.filter(g => g.state === "pre"),
  schedule: async t => ALL.filter(g => g.home.name === t.name || g.away.name === t.name).map(g => { const home = g.home.name === t.name; return { id: g.eventId, date: g.date!, opponent: nick(home ? g.away.name : g.home.name), home, state: g.state, ...(g.state === "post" ? { result: `${home ? "W" : "L"} 110-101` } : {}) }; }),
  day: async k => ALL.filter(g => g.date && new Date(Date.parse(g.date) - 5 * 3600_000).toISOString().slice(0, 10) === k), venues: async () => ({ ok: false, venues: [] }), circles: () => [{ id: "c1", name: "Chicago Bulls Fan Circle", category: "NBA", description: "", image: "" }],
  places: async () => ({ ok: true, venues: [{ id: "p", name: "Lou's", address: "1 St", kind: "Pizza", location: null, rating: 4.7, ratingCount: 900, openNow: true, mapsUrl: null, photo: null, photoCredit: null }] }), canPlace: async () => true, here: () => ({ lat: 41.9, lng: -87.6 }),
  standings: async () => [{ name: "East", rows: [{ place: 1, team: "Chicago Bulls", abbr: "CHI", record: "20-8", streak: "W2" }, { place: 2, team: "Miami Heat", abbr: "MIA", record: "14-15" }, { place: 3, team: "Boston Celtics", abbr: "BOS", record: "12-16" }] }], news: async () => [{ title: "Big trade", summary: "", at: "", url: "https://www.espn.com/x" }], injuries: async () => [{ player: "Sam Guard", status: "Out", note: "", at: "" }],
  game: async (_, id) => { const g = ALL.find(x => x.eventId === id)!; return { title: `${g.away.name} at ${g.home.name}`, home: g.home.name, away: g.away.name, date: g.date!, venue: "Arena", city: g.city!, state: g.state, detail: "", score: g.state === "post" ? `${g.home.name} 110, ${g.away.name} 101` : "", periods: g.state === "post" ? ["x"] : [], leaders: g.state === "post" ? [{ team: g.home.name, what: "Points", player: "Sam Guard", line: "31" }] : [] }; }, ...over });
const hands = (over: Partial<Services> = {}): Hands => ({ services: services(over), prefs: { ...DEFAULT_PREFS, teamId: TEAM_PROFILES.find(t => t.name === "Chicago Bulls")!.id }, mine: { joined: [], followed: [], rsvps: {}, events: [] }, show: b => { shown.push(...b); }, doing: vi.fn(), move: vi.fn(), open: h => { opened = h; }, ...calls });
const say = async (text: string, thread: Thread = FRESH, over: Partial<Services> = {}) => { shown = []; opened = ""; return answerLocally(text, hands(over), thread); };
const kinds = () => shown.map(b => b.kind);
beforeEach(() => { setMemory(true); forgetAll(); live.from = ""; Object.values(calls).forEach(f => f.mockClear()); });

describe("the built-in mind, with nothing connected", () => {
  it.each([
    ["Find tickets", "tickets"], ["Plan my game day", "itinerary"], ["Find my circle", "circles"], ["Host an event", "host"], ["bulls tix", "tickets"], ["when do the bulls play next?", "schedule"], ["whats on tonight", ""], ["any games this weekend", "games"],
    ["who's in first place in the nba", "standings"], ["bulls standings", "standings"], ["how good are the bulls this season", "standings"], ["is anyone hurt on the bulls", "injuries"], ["bulls injury report", "injuries"], ["whats new with the bulls", "news"], ["any trade rumors", "news"],
    ["did the bulls win last night", ""], ["how did the bulls do", "stats"], ["who scored the most for the bulls", "stats"], ["bulls games in january", "schedule"], ["bulls vs celtics", "schedule"], ["when do the bulls play boston celtics", "schedule"], ["bulls home games", "schedule"], ["games in Dallas", "games"], ["NBA games on christmas eve", "games"],
    ["plan a trip to see the bulls", "trip"], ["get me to a bulls game in january", "trip"], ["book the whole trip for the bulls game", "trip"], ["I want to fly to Dallas for a game", "trip"], ["weekend trip to Boston for a Bulls game, 2 nights for 4 people", "trip"],
    ["find me a good pizza place in Chicago", "venues"], ["where should we eat before the bulls game", "venues"], ["im hungry", "venues"], ["tacos near me", "venues"], ["hotels near the arena", "venues"], ["best sports bar in Dallas", "venues"], ["recommend a resturant near me", "venues"],
    ["watch parties near me", ""], ["check my rsvps", "plans"], ["what do i have coming up", ""], ["show my trips", "plans"], ["invite my friends", "invite"], ["meet Travis Kelce", "athletes"], ["cowbys tickts", ""],
  ])("%s", async (text, kind) => { const r = await say(text); expect(r.say.length).toBeGreaterThan(5); if (kind) expect(kinds(), r.say).toContain(kind); expect(r.say).not.toMatch(/undefined|NaN|not sure I got/); });

  it("plans the right trip: month, city, nights, people", async () => {
    await say("get me to a bulls game in january"); expect(shown.find(b => b.kind === "trip")).toMatchObject({ trip: { id: "NBA/3", nights: 0 } });
    await say("trip from Chicago to Dallas to watch the Bulls, 2 nights for 4 people"); expect(shown.find(b => b.kind === "trip")).toMatchObject({ trip: { id: "NBA/2", nights: 2, people: 4, from: "Chicago" } });
  });
  it("follows a conversation", async () => {
    let r = await say("bulls games in january"); r = await say("plan a trip for the second one", r.thread); expect(shown).toMatchObject([{ kind: "trip", trip: { id: "NBA/4", city: "Boston, MA" } }]);
    r = await say("what about food there", r.thread); expect(kinds()).toContain("venues"); expect(shown[0]).toMatchObject({ city: "Boston" });
    r = await say("watch parties in Chicago"); const n = r.thread.parties.length; expect(n).toBeGreaterThan(0); await say("rsvp to the first one", r.thread); expect(shown).toMatchObject([{ kind: "confirm", id: r.thread.parties[0]!.id }]);
  });
  it("keeps a trip's stadium in mind for food", async () => { const r = await say("trip to Boston to see the Bulls"); await say("food near the stadium", r.thread); expect(shown).toMatchObject([{ kind: "venues", city: "Boston", title: "Places to eat by Arena" }]); });
  it("takes yes and no for an answer", async () => { const r = await say("bulls games in january"); await say("yes please", r.thread); expect(kinds()).toEqual(["trip"]); expect((await say("nah")).say).toContain("No problem"); });
  it("never leaves tickets at a dead end", async () => { const later = await say("bulls tickets", FRESH, { upcoming: async () => [] }); expect(later.say).toContain("home to Heat"); expect(shown.at(-1)).toMatchObject({ kind: "handoff", site: "SeatGeek" }); });
  it("asks when it needs a team, then carries on", async () => { const none = { fan: { city: "Chicago", teams: [], leagues: [] } }; const h = { ...hands(none), prefs: DEFAULT_PREFS }; shown = []; const q = await answerLocally("plan a trip to a game", h, FRESH); expect(q.say).toContain("Which team"); await answerLocally("the Bulls", h, q.thread); expect(kinds()).toContain("trip"); });
  it("remembers what fans say and uses it", async () => { expect((await say("I love wings")).say).toContain("keep that in mind"); expect(memory().facts[0]!.text).toBe("I love wings"); expect((await say("where should we eat")).say).toContain("remembered you like wings"); await say("call me Kris"); expect((await say("hey")).say).toContain("Kris"); expect((await say("what do you remember about me")).say).toContain("wings"); });
  it("runs the app: pages, city, team colors, following", async () => {
    await say("take me to discover"); expect(opened).toBe("/discover"); await say("I live in Dallas"); expect(calls.setCity).toHaveBeenCalledWith("Dallas"); await say("I'm a huge Cowboys fan"); expect(calls.setPrefs).toHaveBeenCalledWith(expect.objectContaining({ teamId: TEAM_PROFILES.find(t => t.name === "Dallas Cowboys")!.id })); await say("follow the Lakers"); expect(calls.toggleTeam).toHaveBeenCalled(); await say("turn off game updates"); expect(calls.setPrefs).toHaveBeenLastCalledWith({ updates: false });
  });
  it("gives a real opinion from records, and answers small talk and rules", async () => { expect((await say("who will win bulls or heat")).say).toMatch(/lean Bulls: 20-8 against 14-15/); expect((await say("what is offsides")).say).toContain("goal line"); expect((await say("tell me a joke")).say).toMatch(/\?/); expect((await say("are you real?")).say).toContain("companion"); expect((await say("asdf qwer zxcv")).mood).toBe("lost"); });
  it("still helps with food when no place service is connected", async () => { const r = await say("pizza near me", FRESH, { places: async () => ({ ok: false, venues: [] }), canPlace: async () => false, here: () => null }); expect(r.say).toContain("Google Maps"); expect(shown).toMatchObject([{ kind: "handoff", url: expect.stringContaining("pizza%20near%20me") }]); });
  it("knows the page the fan came from", async () => { live.from = "/games/NBA/9"; expect((await say("tell me more about this game")).say).toContain("110"); });
});
describe("reading what fans type", () => {
  it.each([["in january", "2027-01-01", "2027-01-31"], ["december", "2026-12-23", "2026-12-31"], ["the 26th", "2026-12-26", "2026-12-26"], ["the 4th", "2027-01-04", "2027-01-04"], ["1/10", "2027-01-10", "2027-01-10"], ["january 16th", "2027-01-16", "2027-01-16"], ["next weekend", "2027-01-02", "2027-01-03"], ["next week", "2026-12-28", "2027-01-03"], ["next month", "2027-01-01", "2027-01-31"], ["christmas", "2026-12-25", "2026-12-25"], ["new years eve", "2026-12-31", "2026-12-31"], ["tonight", "2026-12-23", "2026-12-23"], ["this weekend", "2026-12-26", "2026-12-27"]])("%s", (t, from, to) => { expect(findRange(`games ${t}`, NOW)).toMatchObject({ from, to }); });
  it("reads no date where there is none", () => { for (const t of ["may I see tickets", "march over there", "bulls tickets"]) expect(findRange(t, NOW)).toBeNull(); });
  it("fixes near misses but leaves real words alone", () => { expect(fixWords("cowbys tickts tomorow")).toBe("cowboys tickets tomorrow"); expect(fixWords("a beer and some beans in the stage")).toBe("a beer and some beans in the stage"); });
});
