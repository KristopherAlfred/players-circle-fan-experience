import { expect, it } from "vitest";
import { gameDayIdeas, toggleAlert, toggleSaved, venueDirections } from "@/lib/fancircle/gameDay";

const uga = { league: "CFB" as const, state: "pre", home: "Georgia Bulldogs", away: "Ohio State Buckeyes", city: "Athens, GA" };

it("recommends tailgates, specials, player moments and parties to a fan going to the game", () => {
  const kinds = gameDayIdeas(uga, "going").map(i => i.kind);
  for (const kind of ["tailgate", "special", "players", "party"]) expect(kinds).toContain(kind);
});

it("keeps meeting the players behind Players Circle and everything else open", () => {
  const ideas = gameDayIdeas(uga, "going");
  expect(ideas.filter(i => i.premium).map(i => i.title)).toEqual(["Meet the players after the game"]);
});

it("recommends watch parties to a fan who is not at the stadium", () => {
  const ideas = gameDayIdeas(uga, "watching");
  expect(ideas.some(i => i.kind === "watch-party")).toBe(true);
  expect(ideas.some(i => i.kind === "tailgate")).toBe(false);
});

it("offers tailgates only for football", () => {
  expect(gameDayIdeas({ ...uga, league: "NBA" }, "going").some(i => i.title.includes("tailgate"))).toBe(false);
});

it("has nothing to plan for a finished game", () => {
  expect(gameDayIdeas({ ...uga, state: "post" }, "going")).toEqual([]);
});

it("gives directions only when the venue is known", () => {
  expect(venueDirections(undefined, "Athens, GA")).toBeNull();
  expect(venueDirections("Sanford Stadium", "Athens, GA")).toContain("Sanford%20Stadium%2C%20Athens%2C%20GA");
});

it("saves and removes plan items and alerts per game", () => {
  let s = toggleSaved({ saved: {}, alerts: [] }, "g1", "a");
  s = toggleSaved(s, "g2", "a");
  expect(s.saved).toEqual({ g1: ["a"], g2: ["a"] });
  expect(toggleSaved(s, "g1", "a").saved["g1"]).toEqual([]);
  expect(toggleAlert(toggleAlert(s, "g1"), "g1").alerts).toEqual([]);
});
