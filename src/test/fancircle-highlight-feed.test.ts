import { describe, expect, it } from "vitest";
import { finishedGames } from "@/lib/fancircle/highlightFeed";

const side = (name: string, homeAway: string, score: string, winner: boolean) => ({ homeAway, score, winner, team: { displayName: name, shortDisplayName: name, abbreviation: name.slice(0, 3).toUpperCase(), logo: `https://img/${name}.png` } });
const game = (id: string, date: string, state: string, cs: unknown[]) => ({ id, date, competitions: [{ status: { type: { state } }, competitors: cs }] });

describe("league highlight feed", () => {
  it("lists only finished games, newest first, from the winner's side", () => {
    const games = finishedGames({ events: [
      game("1", "2026-11-28T18:00Z", "post", [side("Baylor", "home", "24", false), side("Houston", "away", "27", true)]),
      game("2", "2026-12-05T18:00Z", "post", [side("Georgia", "home", "31", true), side("Texas", "away", "17", false)]),
      game("3", "2026-12-12T18:00Z", "pre", [side("Army", "home", "0", false), side("Navy", "away", "0", false)]),
    ] }, "CFB");
    expect(games.map(g => g.gameId)).toEqual(["2", "1"]);
    expect(games[0]).toMatchObject({ teamName: "Georgia", opponent: "Texas", home: true, result: "W 31-17" });
    expect(games[1]).toMatchObject({ teamName: "Houston", opponent: "Baylor", home: false, result: "W 27-24" });
  });
});
