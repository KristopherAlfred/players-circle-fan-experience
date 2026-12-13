import { describe, expect, it } from "vitest";
import { gameWhen, liveNowGames, matchupCounts, nickname, pickNextGame } from "@/lib/fancircle/homeScreen";
import type { ScoreGame } from "@/lib/fancircle/scores";

const game = (id: string, league: ScoreGame["league"], state: string, home: string, away: string, date = "2026-12-13T20:00:00Z"): ScoreGame =>
  ({ id, eventId: id, league, state, detail: "", date, home: { abbr: "H", name: home, score: "0" }, away: { abbr: "A", name: away, score: "0" } });
const games = [game("1", "NFL", "in", "Dallas Cowboys", "Philadelphia Eagles"), game("2", "NBA", "pre", "Dallas Mavericks", "Los Angeles Lakers"), game("3", "CFB", "pre", "Baylor Bears", "TCU Horned Frogs", "2026-12-13T23:00:00Z")];

describe("Home screen data", () => {
  it("shows only games in progress under Live Now, and every game on See All", () => {
    expect(liveNowGames(games, null).map(g => g.id)).toEqual(["1"]);
    expect(liveNowGames(games, null, true)).toHaveLength(3);
  });
  it("shows a verified fan only their own team's game", () => {
    expect(liveNowGames(games, "Baylor Bears").map(g => g.id)).toEqual(["3"]);
    expect(pickNextGame(games, ["Baylor Bears"], [], true)?.id).toBe("3");
    expect(pickNextGame(games, ["LSU Tigers"], ["NBA"], true)).toBeUndefined();
  });
  it("picks a followed team's game first, then the fan's leagues", () => {
    expect(pickNextGame(games, ["Los Angeles Lakers"], ["CFB"], false)?.id).toBe("2");
    expect(pickNextGame(games, [], ["CFB"], false)?.id).toBe("3");
  });
  it("never invents a fans-going total", () => {
    const counts = matchupCounts(["Dallas Cowboys", "Los Angeles Lakers"]);
    expect(counts.fansGoing).toBeNull();
    expect(counts.watchParties).toBeGreaterThan(0);
    expect(counts.circles).toBeGreaterThan(0);
  });
  it("names teams and times the way the card shows them", () => {
    expect(nickname("Dallas Mavericks")).toBe("Mavericks");
    expect(gameWhen("2026-12-13T19:30:00", new Date("2026-12-13T09:00:00"))).toBe("Today • 7:30 PM");
  });
});
