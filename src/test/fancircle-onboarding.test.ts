import { describe, expect, it } from "vitest";
import { readPicks, withTeamCircles } from "@/lib/fancircle/fanPicks";
import { ballSize, domeAt, dragAt, findTeams, FOUNTAIN, fountainAt, isDroplet, launches, offerCircles, RISE_SECONDS, teamLeagues } from "@/lib/fancircle/onboarding";

const SIZE = { w: 372, h: 760 };
describe("what the setup offers", () => {
  it("offers teams from the fan's sports, or every league when their sport has none", () => {
    expect(teamLeagues(["nba", "nfl"]).sort()).toEqual(["NBA", "NFL"]); expect(teamLeagues(["tennis"]).length).toBeGreaterThan(4); expect(teamLeagues(["cfb", "cbb"])).toEqual(["College"]);
    expect(findTeams("", "NBA", ["team-miami-heat"])[0]!.name).toBe("Miami Heat"); expect(findTeams("chicago", "NFL", []).map(t => t.league)).toContain("NBA"); expect(findTeams("zzz", "NBA", [])).toEqual([]);
  });
  it("puts the fan's team circles first, then their sports, with no repeats", () => {
    const o = offerCircles(["team-chicago-bulls"], ["nba"], "Dallas"), ids = o.map(x => x.circle.id); expect(ids[0]).toBe("fan-circle-team-chicago-bulls"); expect(ids).toEqual([...new Set(ids)]); expect(ids).toEqual(expect.arrayContaining(["preview-chicago-hoops", "basketball", "local-events-tx"])); expect(ids).not.toContain("football-fans");
    expect(offerCircles([], [], "Chicago").length).toBeGreaterThan(2);
  });
  it("keeps picks between visits and copes with damaged storage", () => { expect(readPicks('{"teams":["a","a",3],"circles":"x"}')).toEqual({ teams: ["a"], circles: [] }); expect(readPicks("{bad")).toEqual({ teams: [], circles: [] }); expect(withTeamCircles(["t"], ["c", "fan-circle-t"])).toEqual(["c", "fan-circle-t"]); });
});
describe("how the glass moves", () => {
  it("rests with only its top showing and gathers as it is dragged", () => { const d = domeAt(SIZE); expect(d.y - d.r).toBeCloseTo(760 * .735); expect(d.y).toBeGreaterThan(760); const up = dragAt(SIZE, 200); expect(up.y).toBeLessThan(d.y - 190); expect(up.r).toBeLessThan(d.r); expect(dragAt(SIZE, -500).y - d.y).toBeLessThan(12); });
  it("launches on a long or quick swipe, not a nudge", () => { expect(launches(130, 0, 760)).toBe(true); expect(launches(30, .9, 760)).toBe(true); expect(launches(30, .1, 760)).toBe(false); expect(launches(-40, 0, 760)).toBe(false); });
  it("sends balls from the glass up and off the top, growing, inside the screen's width", () => {
    const from = { x: 186, y: 280 }; for (let i = 0; i < FOUNTAIN; i++) { const born = (i / FOUNTAIN) * RISE_SECONDS; expect(fountainAt(i, born - .1, from, SIZE).o).toBe(0); const a = fountainAt(i, born + .4, from, SIZE), b = fountainAt(i, born + 3, from, SIZE), c = fountainAt(i, born + RISE_SECONDS * .99, from, SIZE); expect(a.y).toBeGreaterThan(b.y); expect(b.s).toBeGreaterThan(a.s); expect(c.y).toBeLessThan(-60); expect(Math.abs(b.x - 186)).toBeLessThan(195); }
    expect(isDroplet(3)).toBe(true); expect(ballSize(3)).toBeLessThan(15); expect(fountainAt(1, 0, from, SIZE, true)).toEqual(fountainAt(1, 9, from, SIZE, true));
  });
});
