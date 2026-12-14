import { describe, expect, it } from "vitest";
import { carouselOffset, carouselSnap, carouselWheelDelta, gameWhen, liveNowGames, matchupCounts, nickname, pickNextGame } from "@/lib/fancircle/homeScreen";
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
  it("loops the carousel for ever in both directions", () => {
    expect([0, 1, 2, 3].map(i => carouselOffset(i, 0, 4))).toEqual([0, 1, 2, -1]);
    expect(carouselOffset(0, 4, 4)).toBe(0);
    expect(carouselOffset(3, -1, 4)).toBe(0);
    expect(carouselOffset(0, -9, 4)).toBe(1);
    expect(carouselOffset(1, 0.5, 4)).toBeCloseTo(0.5);
  });
  it("turns one card on a short swipe in either direction without skipping", () => {
    expect(carouselSnap(0, .2)).toBe(1);
    expect(carouselSnap(0, -.2)).toBe(-1);
    expect(carouselSnap(3, 3.8)).toBe(4);
    expect(carouselSnap(-4, -4.8)).toBe(-5);
  });
  it("keeps the current card for a tap or tiny movement", () => {
    expect(carouselSnap(0, .05)).toBe(0);
    expect(carouselSnap(2, 1.9)).toBe(2);
  });
  it("follows horizontal two-finger gestures without taking over vertical scrolling or pinch zoom", () => {
    expect(carouselWheelDelta(80, 4, 0, false, false)).toBe(80);
    expect(carouselWheelDelta(-80, -4, 0, false, false)).toBe(-80);
    expect(carouselWheelDelta(4, 80, 0, false, false)).toBeNull();
    expect(carouselWheelDelta(0, 80, 0, true, false)).toBe(80);
    expect(carouselWheelDelta(80, 0, 0, false, true)).toBeNull();
  });
  it("normalizes line and page wheel units", () => {
    expect(carouselWheelDelta(2, 0, 1, false, false)).toBe(32);
    expect(carouselWheelDelta(-1, 0, 2, false, false)).toBe(-280);
  });
});
