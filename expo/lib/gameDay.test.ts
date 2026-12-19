import { describe, expect, it } from "bun:test";

import { gameDayIdeas, toggleAlert, toggleIdea, venueDirections } from "./gameDay";
import { awayWinChance, feedRank, gameLink, homeWinChance } from "./scores";

describe("game page", () => {
  it("reads the win chance from the feed and never invents one", () => {
    expect(homeWinChance({ winprobability: [{ homeWinPercentage: 0.2 }, { homeWinPercentage: 0.637 }] })).toBe(63.7);
    expect(homeWinChance({ predictor: { homeTeam: { gameProjection: "58.44" } } })).toBe(58.4);
    expect(homeWinChance({})).toBeNull();
    expect(awayWinChance(63.7)).toBe(36.3);
  });
  it("shows a ranking only inside the top 25", () => {
    expect(feedRank(4)).toBe(4);
    expect(feedRank(99)).toBeUndefined();
    expect(feedRank(0)).toBeUndefined();
  });
  it("links college and soccer games to their coverage pages", () => {
    expect(gameLink("CFB", "1")).toBe("https://www.espn.com/college-football/game/_/gameId/1");
    expect(gameLink("MLS", "2")).toBe("https://www.espn.com/soccer/game/_/gameId/2");
  });
});

describe("game day guide", () => {
  const game = { league: "NFL", state: "pre", home: "Kansas City Chiefs", away: "Denver Broncos", city: "Kansas City, MO" };
  it("offers nothing once the game is over", () => {
    expect(gameDayIdeas({ ...game, state: "post" }, "going")).toEqual([]);
  });
  it("lists tailgates for football and meetups for other sports, naming the real teams", () => {
    expect(gameDayIdeas(game, "going")[0]?.title).toBe("Kansas City Chiefs tailgates open to visitors");
    expect(gameDayIdeas({ ...game, league: "NBA" }, "going")[0]?.title).toBe("Pregame fan meetups");
    expect(gameDayIdeas(game, "watching").some((i) => i.title === "Denver Broncos and Kansas City Chiefs watch parties")).toBe(true);
  });
  it("keeps player meetups for Players Circle members only", () => {
    const premium = gameDayIdeas(game, "going").filter((i) => i.premium);
    expect(premium.map((i) => i.title)).toEqual(["Meet the players after the game"]);
  });
  it("adds and removes plan items and alerts per game", () => {
    const one = toggleIdea({ saved: {}, alerts: [] }, "NFL-1", "a");
    expect(one.saved["NFL-1"]).toEqual(["a"]);
    expect(toggleIdea(one, "NFL-1", "a").saved["NFL-1"]).toEqual([]);
    expect(toggleAlert(toggleAlert(one, "NFL-1"), "NFL-1").alerts).toEqual([]);
  });
  it("gives directions only when the feed names a venue", () => {
    expect(venueDirections(undefined, "Miami")).toBeNull();
    expect(venueDirections("Hard Rock Stadium", "Miami Gardens, FL")).toContain("Hard%20Rock%20Stadium%2C%20Miami%20Gardens%2C%20FL");
  });
});
