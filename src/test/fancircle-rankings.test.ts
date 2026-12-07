import { expect, it } from "vitest";
import { pickRankings } from "@/lib/fancircle/rankings";
import { feedRank, playoffRound, tickerPlayoffGames, type ScoreGame } from "@/lib/fancircle/scores";
import { mergeSchedules, parseSchedule } from "@/lib/fancircle/teamSchedule";

const row = (id: string, current: number) => ({ current, team: { id } });

it("treats the feed's unranked markers as no ranking", () => {
  expect(feedRank(99)).toBeUndefined();
  expect(feedRank(0)).toBeUndefined();
  expect(feedRank(undefined)).toBeUndefined();
  expect(feedRank(8)).toBe(8);
});

it("prefers a playoff seed, then the playoff ranking, then the AP poll, and leaves unranked teams out", () => {
  const picked = pickRankings({ rankings: [
    { type: "ap", ranks: [row("252", 10), row("30", 12), row("9", 20)] },
    { type: "cfp", ranks: [row("252", 8), row("30", 12)] },
    { type: "tournament", ranks: [row("252", 8), row("68", 12)] },
  ] });
  expect(picked["252"]).toEqual({ rank: 8, label: "Playoff seed" });
  expect(picked["30"]).toEqual({ rank: 12, label: "Playoff ranking" });
  expect(picked["9"]).toEqual({ rank: 20, label: "AP Top 25" });
  expect(picked["1"]).toBeUndefined();
});

it("names the playoff round and ignores other bowls", () => {
  expect(playoffRound("College Football Playoff First Round Game")).toBe("First Round");
  expect(playoffRound("College Football Playoff Quarterfinal at the Chick-fil-A Peach Bowl")).toBe("Quarterfinal");
  expect(playoffRound("College Football Playoff National Championship Presented by AT&T")).toBe("National Championship");
  expect(playoffRound("Union Home Mortgage Gasparilla Bowl")).toBeNull();
  expect(playoffRound(undefined)).toBeNull();
});

it("keeps undecided matchups and long-finished playoff games out of the scores", () => {
  const side = (abbr: string) => ({ abbr, name: abbr === "TBD" ? "TBD" : abbr, score: "" });
  const game = (id: string, away: string, home: string, state = "pre", date = "2026-12-19T01:00Z"): ScoreGame => ({ id, eventId: id, league: "CFB", state, detail: "", away: side(away), home: side(home), date });
  const now = Date.parse("2026-12-30T00:00Z");
  const kept = tickerPlayoffGames([game("a", "IU", "BYU"), game("b", "TBD", "UGA"), game("c", "TBD", "TBD"), game("d", "IOWA", "TENN", "post")], now);
  expect(kept.map(g => g.id)).toEqual(["a", "b"]);
});

it("adds the playoff game and both rankings to a team's schedule", () => {
  const event = (id: string, note?: string) => ({ id, date: "2026-12-19T01:00Z", competitions: [{ notes: note ? [{ headline: note }] : [], status: { type: { state: "pre" } }, competitors: [
    { homeAway: "home", team: { id: "252", shortDisplayName: "BYU" }, curatedRank: { current: 8 } },
    { homeAway: "away", team: { id: "84", shortDisplayName: "Indiana" }, curatedRank: { current: id === "p" ? 9 : 99 } },
  ] }] });
  const regular = parseSchedule({ events: [event("r")] }, "252");
  const post = parseSchedule({ events: [event("p", "College Football Playoff First Round Game"), event("r")] }, "252");
  const all = mergeSchedules(regular, post);
  expect(all.map(g => g.id)).toEqual(["r", "p"]);
  expect(all[1]).toMatchObject({ opponent: "Indiana", opponentRank: 9, rank: 8, note: "College Football Playoff First Round Game" });
  expect(all[0]?.opponentRank).toBeUndefined();
});
