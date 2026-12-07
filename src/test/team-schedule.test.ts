import { describe, expect, it } from "vitest";
import { latestFinal, scheduleLeague, scheduleSource, scheduleWindow, teamWinChance } from "@/lib/fancircle/teamSchedule";
describe("team schedule", () => {
  it("finds the feed for a team from its source link", () => {
    expect(scheduleSource("https://www.espn.com/nfl/team/_/name/dal/dallas-cowboys")).toEqual({ path: "football/nfl", id: "dal" });
    expect(scheduleSource("https://www.espn.com/college-football/team/_/id/239/baylor-bears")).toEqual({ path: "football/college-football", id: "239" });
    expect(scheduleSource(undefined)).toBeNull();
  });
  it("shows recent results then upcoming games", () => {
    const now = Date.parse("2026-12-07T12:00:00Z");
    const g = (id: string, date: string, state: string) => ({ id, date, opponent: id, home: true, state });
    const w = scheduleWindow([g("c", "2026-12-14T18:00:00Z", "pre"), g("a", "2026-11-30T18:00:00Z", "post"), g("b", "2026-12-01T18:00:00Z", "post")], now);
    expect(w.map(x => x.id)).toEqual(["a", "b", "c"]);
    expect(latestFinal([g("c", "2026-12-14T18:00:00Z", "pre"), g("b", "2026-12-01T18:00:00Z", "post"), g("a", "2026-11-30T18:00:00Z", "post")])?.id).toBe("b");
  });
  it("links a past game to the right league's highlights page", () => {
    expect(scheduleLeague("https://www.espn.com/college-football/team/_/id/239/baylor-bears")).toBe("CFB");
    expect(scheduleLeague("https://www.espn.com/nba/team/_/name/atl/atlanta-hawks")).toBe("NBA");
    expect(scheduleLeague(undefined)).toBeNull();
  });
  it("turns the home side's projection into this team's win chance", () => {
    expect(teamWinChance(63.7, true)).toBe(64);
    expect(teamWinChance(63.7, false)).toBe(36);
    expect(teamWinChance(null, true)).toBeNull();
    expect(teamWinChance(undefined, false)).toBeNull();
    expect(teamWinChance(Number.NaN, true)).toBeNull();
  });
});
