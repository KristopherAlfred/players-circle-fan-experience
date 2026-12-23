import { describe, expect, it, vi } from "vitest";
import { companionCommand, DEFAULT_PREFS, readPrefs } from "@/lib/fancircle/ai/companion";
import { arc, lapPoint, lids, perch, poseFor, spring, step } from "@/lib/fancircle/ai/companionMotion";
import { nextLook, teamLeagues, teamLine, teamUpdate } from "@/lib/fancircle/ai/favoriteTeam";
import { findCity, findDays, findGuests, findTeam, NO_TOPIC, planFor } from "@/lib/fancircle/ai/intent";
import { respond } from "@/lib/fancircle/ai/orchestrator";
import { glassPalette, RUBY, teamColors } from "@/lib/fancircle/ai/teamColors";
import type { Services } from "@/lib/fancircle/ai/types";
import type { ScoreGame } from "@/lib/fancircle/scores";
import { TEAM_PROFILES, teamById } from "@/lib/fancircle/teamCatalog";

const NOW = Date.parse("2026-12-23T17:00:00Z"); // A Wednesday.
const game = (over: Partial<ScoreGame> = {}): ScoreGame => ({ id: "NBA-1", eventId: "1", league: "NBA", state: "pre", detail: "", date: "2026-12-26T01:00:00Z", venue: "United Center", city: "Chicago, IL", home: { abbr: "CHI", name: "Chicago Bulls", score: "0" }, away: { abbr: "NYK", name: "New York Knicks", score: "0" }, ...over });
const services = (over: Partial<Services> = {}): Services => ({ now: NOW, fan: { city: "Chicago", teams: ["Chicago Bulls"], leagues: ["NBA"] }, scores: async () => [], upcoming: async () => [game()], schedule: async () => [], venues: async () => ({ ok: false, venues: [] }), circles: () => [{ id: "c1", name: "Chicago Bulls Fan Circle", category: "NBA", description: "", image: "" }], places: async () => ({ ok: false, venues: [] }), canPlace: async () => true, here: () => null, day: async () => [], standings: async () => [], news: async () => [], injuries: async () => null, game: async () => null, ...over });

describe("understanding a fan", () => {
  it.each([["Plan my game day", ["planner"]], ["Find tickets", ["tickets"]], ["Find my circle", ["community"]], ["Host an event", ["host"]], ["watch parties in Dallas", ["parties"]], ["a sports bar in Austin", ["restaurants"]], ["when do the Bulls play next", ["sports"]], ["meet Travis Kelce", ["athletes"]], ["host a Cowboys watch party for 12", ["host"]], ["tickets and a place to eat in Chicago", ["tickets", "restaurants"]], ["asdf qwerty", []]])("%s", (text, agents) => { expect(planFor(text, NOW, []).agents).toEqual(agents); });
  it("finds teams without mistaking everyday words for them", () => {
    expect(findTeam("cowboys tickets")?.name).toBe("Dallas Cowboys");
    expect(findTeam("baylor bears game")?.name).toBe("Baylor Bears");
    expect(findTeam("bears game", ["Chicago Bears"])?.name).toBe("Chicago Bears");
    expect(findTeam("feeling the heat outside with a wild storm")?.name).not.toBe("Miami Heat");
    expect(findTeam("heat tickets")?.name).toBe("Miami Heat");
  });
  it("reads cities, group sizes and days", () => {
    expect(findCity("bars in New Orleans", null)).toBe("New Orleans");
    expect(findCity("Chicago Bulls schedule", teamById("team-chicago-bulls")!)).toBeNull();
    expect(findGuests("host for 12 people")).toBe(12); expect(findGuests("six friends")).toBe(6); expect(findGuests("find tickets")).toBeNull();
    expect(findDays("this weekend", NOW).map(d => d.key)).toEqual(["2026-12-26", "2026-12-27"]);
    expect(findDays("on friday", NOW)[0]?.key).toBe("2026-12-25");
  });
  it("remembers the team for a follow-up", () => {
    const first = planFor("When do the Bulls play?", NOW, []);
    expect(planFor("what about tickets", NOW, [], first.topic).topic.team?.name).toBe("Chicago Bulls");
  });
});

describe("answers", () => {
  it("plans a real game and offers an invite without sending it", async () => {
    const r = await respond("Plan my game day", NO_TOPIC, services());
    expect(r.blocks.map(b => b.kind)).toEqual(["itinerary", "tickets", "invite", "ideas"]);
    expect(r.say).toContain("Bulls");
  });
  it("lists tickets for the asked team only, and says so when there are none", async () => {
    expect((await respond("Bulls tickets", NO_TOPIC, services())).blocks[0]).toMatchObject({ kind: "tickets" });
    const none = await respond("Lakers tickets", NO_TOPIC, services());
    expect(none.blocks.some(b => b.kind === "tickets")).toBe(false); expect(none.say).toContain("No Lakers games");
  });
  it("never lists a watch party that has already happened", async () => {
    const r = await respond("watch parties", NO_TOPIC, services());
    for (const b of r.blocks) if (b.kind === "parties") for (const c of b.parties) expect(c.event.date === null || c.event.date >= "2026-12-23").toBe(true);
  });
  it("explains how to recover when a source is down", async () => {
    const r = await respond("a bar in Austin", NO_TOPIC, services()); expect(r.ok).toBe(false); expect(r.say).toContain("isn't connected"); expect(r.blocks.at(-1)?.kind).toBe("ideas");
    const broken = await respond("find tickets", NO_TOPIC, services({ scores: () => Promise.reject(new Error("x")) })); expect(broken.ok).toBe(false); expect(broken.say).toContain("Try again");
  });
  it("asks several agents together", async () => { const seen = vi.fn(); await respond("tickets and restaurants in Chicago", NO_TOPIC, services(), seen); expect(seen).toHaveBeenCalledWith(["tickets", "restaurants"]); });
});

describe("the fan's team", () => {
  it("has colours for every team, and lifts dark ones so glass stays visible", () => {
    expect(TEAM_PROFILES.filter(t => !teamColors(t.id)).map(t => t.id)).toEqual([]);
    expect(glassPalette(null)).toBe(RUBY);
    const yankees = glassPalette(teamColors("team-new-york-yankees")); expect(Math.max(...yankees.body)).toBeGreaterThan(.35); expect(yankees.body[2]).toBeGreaterThan(yankees.body[0]);
  });
  it("announces only what changed", () => {
    const live = (h: string, a: string, state = "in") => game({ state, detail: "Q3 4:10", home: { abbr: "CHI", name: "Chicago Bulls", score: h }, away: { abbr: "NYK", name: "New York Knicks", score: a } });
    expect(teamUpdate(game(), live("0", "0"), "Chicago Bulls")?.kind).toBe("start");
    expect(teamUpdate(live("70", "71"), live("73", "71"), "Chicago Bulls")).toMatchObject({ kind: "score", mood: "excited", text: "Bulls score! Bulls lead 73-71. Q3 4:10" });
    expect(teamUpdate(live("70", "71"), live("73", "71"), "New York Knicks")?.kind).toBe("against");
    expect(teamUpdate(live("73", "71"), live("73", "71"), "Chicago Bulls")).toBeNull();
    expect(teamUpdate(live("99", "98"), live("99", "101", "post"), "Chicago Bulls")?.text).toContain("fall 99-101");
    expect(teamUpdate(undefined, live("73", "71"), "Chicago Bulls")).toBeNull();
    expect(teamLine(undefined, "Chicago Bulls")).toBe("No Bulls game today.");
    expect(nextLook(live("1", "2"))).toBe(30_000); expect(nextLook(undefined)).toBeGreaterThan(600_000);
    expect(teamLeagues(teamById("team-baylor-bears")!)).toEqual(["CFB", "CBB"]);
  });
  it("ignores damaged or unknown saved choices", () => { expect(readPrefs("{bad")).toEqual(DEFAULT_PREFS); expect(readPrefs('{"teamId":"team-nope","roam":true}')).toMatchObject({ teamId: null, roam: true }); });
});

describe("the companion", () => {
  it("flies, winks and rests only when it is the one being asked", () => {
    expect(companionCommand("wink at me")).toBe("wink"); expect(companionCommand("Fly around!")).toBe("lap"); expect(companionCommand("follow me around the app")).toBe("roam"); expect(companionCommand("come back")).toBe("rest");
    expect(companionCommand("cheap tickets to fly to the game")).toBeNull(); expect(companionCommand("plan my game day")).toBeNull();
  });
  it("stays on screen and lands where it started", () => {
    const s = { w: 372, h: 760 }, home = { x: 186, y: 250 };
    for (let u = 0; u <= 1; u += .02) { const p = lapPoint(home, s, u); expect(p.x).toBeGreaterThan(0); expect(p.x).toBeLessThan(s.w); expect(p.y).toBeGreaterThan(60); expect(p.y).toBeLessThan(s.h - 60); }
    expect(lapPoint(home, s, 1).x).toBeCloseTo(home.x, 1); expect(arc({ x: 0, y: 0 }, { x: 10, y: 90 }, s, 1)).toEqual({ x: 10, y: 90 });
    for (let i = 0; i < 8; i++) { const p = perch(i, s); expect(p.y).toBeGreaterThan(100); expect(p.y).toBeLessThan(s.h - 100); }
  });
  it("closes one eye to wink, two to blink, and springs settle after a long frame", () => {
    expect(lids("wink", .3)).toMatchObject({ left: 1, right: 0 }); expect(lids("blink", .1)).toMatchObject({ left: 0, right: 0 }); expect(lids("wink", 2).done).toBe(true);
    const s = spring(0); for (let i = 0; i < 60; i++) step(s, 1, 120, .5, .5); expect(s.x).toBeCloseTo(1, 2);
    expect(poseFor("speaking", 1, 1, .8).open).toBeGreaterThan(poseFor("speaking", 1, 1, .1).open); expect(poseFor("error", 1, 1, 0).smile).toBeLessThan(0); expect(poseFor("greeting", .2, 1, 0, true).lift).toBeCloseTo(0);
  });
});
