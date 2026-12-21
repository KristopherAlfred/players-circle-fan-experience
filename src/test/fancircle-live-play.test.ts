import { expect, test } from "vitest";

import { baseballPlay, basketballPlay, footballMarker, footballPlay, hockeyPlay, hoop, liveState, soccerPlay, yardX } from "@/lib/fancircle/livePlay";

const HOME = "24";
const pass = (over: object = {}) => ({
  id: "1", type: { text: "Pass Reception" }, text: "(Shotgun) J.Herbert pass deep left to D.Njoku to LAC 41 for 19 yards (J.Brown).", scoringPlay: false, yardsAfterCatch: 3,
  start: { yardLine: 22, team: { id: "24" } }, end: { yardLine: 41, distance: 10, downDistanceText: "1st & 10 at LAC 41", team: { id: "24" } }, ...over,
});

test("a completed pass flies from behind the line to where it was caught, then is carried to where the play ended", () => {
  const { move, side } = footballPlay(pass(), HOME);
  expect(side).toBe("home");
  expect(move!.from!.x).toBeCloseTo(yardX(16));
  expect(move!.to.x).toBeCloseTo(yardX(38));
  expect(move!.then!.x).toBeCloseTo(yardX(41));
  expect(move!.lift).toBeGreaterThan(0);
  // The home team moves right, so its left is the top of the field.
  expect(move!.to.y).toBeLessThan(0.5);
});

test("the visitors move the other way, and an incomplete pass does not stay on the field", () => {
  const { move, side } = footballPlay({ id: "2", type: { text: "Pass Incompletion" }, text: "B.Purdy pass incomplete short left to D.Samuel.", start: { yardLine: 63, team: { id: "25" } }, end: { yardLine: 63, team: { id: "25" } } }, HOME);
  expect(side).toBe("away");
  expect(move!.to.x).toBeLessThan(move!.from!.x);
  expect(move!.to.y).toBeGreaterThan(0.5);
  expect(move!.gone).toBe(true);
});

test("a run stays on the ground and a play without yard lines moves nothing", () => {
  expect(footballPlay(pass({ type: { text: "Rush" }, text: "M.Jones rush right end for 5 yards.", yardsAfterCatch: undefined }), HOME).move!.lift).toBe(0);
  expect(footballPlay({ id: "3", type: { text: "Timeout" }, text: "Timeout #1 by SF." }, HOME).move).toBeNull();
});

test("the line to gain sits the feed's distance ahead of the ball", () => {
  const m = footballMarker(pass(), HOME)!;
  expect(m.ball).toBeCloseTo(yardX(41));
  expect(m.line).toBeCloseTo(yardX(51));
  expect(m.text).toBe("1st & 10 at LAC 41");
});

test("a basketball shot goes from the feed's spot to that team's basket; a miss comes off the rim", () => {
  const made = basketballPlay({ id: "1", type: { text: "Jump Shot" }, text: "makes 8-foot jumper", team: { id: "27" }, scoringPlay: true, shootingPlay: true, coordinate: { x: 19, y: 6 } }, "17");
  expect(made.side).toBe("away");
  expect(made.move!.to).toEqual(hoop("away"));
  expect(made.move!.from!.x).toBeCloseTo(11.25 / 94);
  expect(made.move!.then).toBeUndefined();
  const miss = basketballPlay({ id: "2", type: { text: "JumpShot" }, text: "misses 29-foot three point jumper", team: { id: "17" }, scoringPlay: false, shootingPlay: true, coordinate: { x: 18, y: 28 } }, "17");
  expect(miss.move!.to).toEqual(hoop("home"));
  expect(miss.move!.then).toBeDefined();
});

test("free throws come from the line and unplaced events move nothing", () => {
  const unplaced = { x: -214748340, y: -214748365 };
  const ft = basketballPlay({ id: "1", type: { text: "Free Throw - 1 of 2" }, text: "makes free throw 1 of 2", team: { id: "17" }, scoringPlay: true, coordinate: unplaced }, "17");
  expect(ft.move!.from!.x).toBeCloseTo(1 - 19 / 94);
  expect(basketballPlay({ id: "2", type: { text: "Substitution" }, text: "enters the game", team: { id: "17" }, coordinate: unplaced }, "17").move).toBeNull();
});

test("a hockey shot slides to the net at its own end", () => {
  const goal = hockeyPlay({ id: "1", type: { text: "Goal" }, text: "Goal", team: { id: "14" }, scoringPlay: true, coordinate: { x: 54, y: -8 } }, "14");
  expect(goal.move!.to.x).toBeCloseTo(189 / 200);
  expect(goal.move!.lift).toBe(0);
  expect(hockeyPlay({ id: "2", type: { text: "Stoppage" }, text: "Icing" }, "14").move).toBeNull();
});

test("a baseball goes where the feed says it was hit; strikeouts and walks move nothing", () => {
  expect(baseballPlay({ id: "1", text: "Turner flied out to right.", period: { type: "Top" } }).move!.to.x).toBeGreaterThan(0.5);
  expect(baseballPlay({ id: "2", text: "Harris II homered to right center (387 feet), Acuña Jr. scored.", period: { type: "Bottom" } }).move!.gone).toBe(true);
  expect(baseballPlay({ id: "3", text: "Harper struck out swinging.", period: { type: "Top" } }).move).toBeNull();
  expect(baseballPlay({ id: "4", text: "Olson walked, Acuña Jr. to second.", period: { type: "Bottom" } }).move).toBeNull();
});

test("a soccer goal ends in the goal the scoring side attacks; fouls move nothing", () => {
  const goal = soccerPlay({ sequence: 2, text: "Goal! Brian White header from very close range to the top right corner.", play: { id: "9", type: { type: "goal---header", text: "Goal - Header" }, team: { displayName: "Vancouver Whitecaps" } } }, "Vancouver Whitecaps");
  expect(goal.side).toBe("home");
  expect(goal.score).toBe(true);
  expect(goal.move!.to.x).toBeGreaterThan(0.95);
  expect(soccerPlay({ sequence: 3, text: "Foul by Brian White.", play: { id: "10", type: { type: "foul", text: "Foul" }, team: { displayName: "Vancouver Whitecaps" } } }, "Vancouver Whitecaps").move).toBeNull();
});

test("a game's plays come oldest first with the latest score", () => {
  const s = liveState("NFL", { header: { competitions: [{ status: { type: { state: "in", shortDetail: "3rd 10:25" } }, competitors: [{ id: "24", homeAway: "home", score: "14" }, { id: "25", homeAway: "away", score: "3" }] }] }, drives: { previous: [{ id: "d1", plays: [pass()] }], current: { id: "d2", plays: [pass({ id: "2" })] } } });
  expect(s.plays.map((p) => p.id)).toEqual(["1", "2"]);
  expect(s.board).toEqual({ home: "14", away: "3", detail: "3rd 10:25", state: "in" });
  expect(s.marker?.text).toBe("1st & 10 at LAC 41");
});
