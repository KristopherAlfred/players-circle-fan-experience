import { describe, expect, it } from "vitest";
import { finishedGames, pickStandout } from "@/lib/fancircle/highlightFeed";

const side = (name: string, homeAway: string, score: string, winner: boolean, rank = 99) => ({ homeAway, score, winner, curatedRank: { current: rank }, team: { displayName: name, shortDisplayName: name, abbreviation: name.slice(0, 3).toUpperCase(), logo: `https://img/${name}.png` } });
const game = (id: string, date: string, state: string, cs: unknown[], extra: object = {}) => ({ id, date, competitions: [{ status: { type: { state }, period: 4 }, competitors: cs, ...extra }] });

describe("league highlight feed", () => {
  it("lists only finished games from the winner's side, the most talked-about first", () => {
    const games = finishedGames({ events: [
      game("blowout", "2026-12-05T18:00Z", "post", [side("Georgia", "home", "41", true), side("Texas", "away", "10", false)]),
      game("thriller", "2026-11-28T18:00Z", "post", [side("Baylor", "home", "33", false, 9), side("Utah", "away", "34", true, 2)], { notes: [{ headline: "Big 12 Championship" }], headlines: [{ shortLinkText: "Utah rally for 34-33 win on TD with 3 seconds left" }] }),
      game("upcoming", "2026-12-12T18:00Z", "pre", [side("Army", "home", "0", false), side("Navy", "away", "0", false)]),
    ] }, "CFB");
    expect(games.map(g => g.gameId)).toEqual(["thriller", "blowout"]);
    expect(games[0]).toMatchObject({ teamName: "Utah", opponent: "Baylor", home: false, result: "W 34-33" });
    expect(games[0]!.buzz).toBeGreaterThan(games[1]!.buzz);
  });
  it("posts the game-winning play rather than a routine one", () => {
    const clip = (id: string, title: string) => ({ id, title, video: `https://v/${id}.mp4` });
    const pick = pickStandout([clip("fg", "Stone Harrington makes 25-yard field goal"), clip("td", "Devon Dampier throws 5-yard TD pass"), clip("win", "Wayshawn Parker's diving TD wins the Big 12 championship for Utah"), clip("full", "Utah vs. Texas Tech: Full Highlights"), clip("talk", "Kirby Smart on winning last SEC Championship: 'We got here regardless'")]);
    expect(pick?.id).toBe("win");
    expect(pickStandout([])).toBeUndefined();
  });

  it("offers several good clips per game and a repeatable shuffle for feed refreshes", async () => {
    const { standoutClips } = await import("@/lib/fancircle/highlightFeed");
    const { shuffled, seededRandom } = await import("@/lib/fancircle/shuffle");
    const mk = (id: string, title: string) => ({ id, title, video: `https://example.com/${id}.mp4` });
    const best = standoutClips([mk("a", "Coach talks about the win"), mk("b", "Game-winning hail mary stuns the crowd"), mk("c", "Returner breaks free for 80-yard score")], 3);
    expect(best.map(h => h.id)).toEqual(["b", "c"]);
    const items = [1, 2, 3, 4, 5, 6, 7, 8];
    const once = shuffled(items, seededRandom(7));
    expect(once).toEqual(shuffled(items, seededRandom(7)));
    expect([...once].sort((x, y) => x - y)).toEqual(items);
    expect(shuffled(items, seededRandom(8))).not.toEqual(once);
  });
});
