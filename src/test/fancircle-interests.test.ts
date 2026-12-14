import { describe, expect, it } from "vitest";
import { DISCOVERY_EVENTS } from "@/lib/fancircle/eventDiscovery";
import { NO_INTERESTS, countdownLabel, eventFits, feedClipSports, cardEvery, circleTeamIds, feedLeagues, likesSport, mixFeed, takeTurns, viralFirst, pickRivalry, readInterests, type FanInterests } from "@/lib/fancircle/fanInterests";
import type { ScoreGame, ScoreLeague } from "@/lib/fancircle/scores";

const fan = (sports: string[], events: string[] = []): FanInterests => ({ sports, events, city: "Chicago", done: true });
const game = (id: string, league: ScoreLeague, state: string): ScoreGame => ({ id, eventId: id, league, state, detail: "", away: { abbr: "A", name: "A", score: "0" }, home: { abbr: "H", name: "H", score: "0" } });

describe("feed interests", () => {
  it("fills the feed from the sports a fan picked and keeps the rest for discovery", () => {
    const picks = fan(["cfb", "cbb", "tennis"]);
    expect(feedLeagues(picks).mine).toEqual(["CFB", "CBB"]);
    expect(feedLeagues(picks).extra).toContain("NBA");
    expect(feedLeagues(picks).extra).not.toContain("CFB");
    expect(feedClipSports(picks).map(s => s.id)).toEqual(["tennis"]);
    expect(likesSport(picks, "College")).toBe(true);
    expect(likesSport(picks, "Tennis")).toBe(true);
    expect(likesSport(picks, "NHL")).toBe(false);
  });

  it("shows every sport until a fan picks, college football first", () => {
    expect(feedLeagues(NO_INTERESTS).mine[0]).toBe("CFB");
    expect(feedLeagues(NO_INTERESTS).mine).toHaveLength(8);
    expect(feedLeagues(NO_INTERESTS).extra).toEqual([]);
    expect(likesSport(NO_INTERESTS, "NHL")).toBe(true);
  });

  it("matches events by sport and by the kinds of events picked", () => {
    const nbaWatch = DISCOVERY_EVENTS.find(e => e.sport === "NBA" && e.category === "Watch Party")!;
    const nflWatch = DISCOVERY_EVENTS.find(e => e.sport === "NFL" && e.category === "Watch Party")!;
    const runClub = DISCOVERY_EVENTS.find(e => e.category === "Run Club")!;
    expect(eventFits(fan(["nba"], ["watch-parties"]), nbaWatch)).toBe(true);
    expect(eventFits(fan(["nba"], ["watch-parties"]), nflWatch)).toBe(false);
    expect(eventFits(fan(["nba"], ["active"]), nbaWatch)).toBe(false);
    expect(eventFits(fan([], ["active"]), runClub)).toBe(true);
    expect(eventFits(NO_INTERESTS, runClub)).toBe(true);
  });

  it("keeps everything a fan asked for and adds one discovery post after every three", () => {
    const mine = ["a", "b", "c", "d", "e", "f", "g"], extra = ["x", "y", "z", "w"];
    expect(mixFeed(mine, extra)).toEqual(["a", "b", "c", "x", "d", "e", "f", "y", "g"]);
    expect(mixFeed([], extra)).toEqual(extra);
    expect(mixFeed(mine, [])).toEqual(mine);
  });

  it("picks one rivalry for the whole day, live games in the fan's sports first", () => {
    const games = [game("n1", "NBA", "in"), game("c1", "CFB", "pre"), game("c2", "CFB", "in"), game("h1", "NHL", "post")];
    expect(pickRivalry(games, ["CFB"], "20261207")?.id).toBe("c2");
    expect(pickRivalry([game("n1", "NBA", "in"), game("c1", "CFB", "pre")], ["NHL"], "20261207")?.id).toBe("n1");
    expect(pickRivalry([game("h1", "NHL", "post")], ["CFB"], "20261207")?.id).toBe("h1");
    expect(pickRivalry([], ["CFB"], "20261207")).toBeUndefined();
    const many = Array.from({ length: 6 }, (_, i) => game(`g${i}`, "NBA", "pre"));
    expect(pickRivalry(many, ["NBA"], "20261207")).toBe(pickRivalry([...many].reverse(), ["NBA"], "20261207"));
  });

  it("counts down to an event and stops once it is over", () => {
    const now = new Date(2026, 11, 7, 16, 0);
    expect(countdownLabel("2026-12-10", "4:00 PM", now)).toBe("Starts in 3 days");
    expect(countdownLabel("2026-12-07", "9:00 PM", now)).toBe("Starts in 5 hours");
    expect(countdownLabel("2026-12-07", "4:20 PM", now)).toBe("Starts in 20 min");
    expect(countdownLabel("2026-12-07", "3:00 PM", now)).toBe("Happening now");
    expect(countdownLabel("2026-12-06", "7:00 PM", now)).toBeNull();
    expect(countdownLabel(null, null, now)).toBeNull();
  });

  it("ignores saved answers it does not recognise", () => {
    expect(readInterests(null)).toEqual(NO_INTERESTS);
    expect(readInterests("not json")).toEqual(NO_INTERESTS);
    expect(readInterests(JSON.stringify({ sports: ["nba", "curling", 4], events: ["tailgates"], city: "Dallas", done: true }))).toEqual({ sports: ["nba"], events: ["tailgates"], city: "Dallas", done: true });
  });

  it("counts followed teams and joined team circles as the fan's circle teams", () => {
    expect(circleTeamIds(["team-byu-cougars"], ["fan-circle-team-georgia-bulldogs", "preview-chicago-hoops", "fan-circle-team-byu-cougars"])).toEqual(["team-byu-cougars", "team-georgia-bulldogs"]);
  });

  it("puts the most talked-about highlights first", () => {
    const posts = [{ id: "a", buzz: 3 }, { id: "clip" }, { id: "b", buzz: 9 }, { id: "c", buzz: 5 }, { id: "d", buzz: 1 }];
    expect(viralFirst(posts).map(p => p.id)).toEqual(["b", "c", "a", "clip", "d"]);
  });

  it("adds one event after every six videos, sponsored and recommended taking turns", () => {
    const videos = Array.from({ length: 14 }, (_, i) => `v${i + 1}`);
    const cards = takeTurns(["s1", "s2"], ["r1"]);
    expect(cards).toEqual(["s1", "r1", "s2"]);
    expect(cardEvery(videos, cards)).toEqual(["v1", "v2", "v3", "v4", "v5", "v6", "s1", "v7", "v8", "v9", "v10", "v11", "v12", "r1", "v13", "v14"]);
    expect(cardEvery(videos.slice(0, 6), cards)).toEqual(videos.slice(0, 6));
    expect(cardEvery(videos, [])).toEqual(videos);
  });
});

describe("feed updates while it is open", () => {
  const post = (key: string, clip: string, buzz?: number) => ({ key, highlight: { id: clip }, ...(buzz === undefined ? {} : { buzz }) });
  it("adds only clips not shown yet", async () => {
    const { unseenPosts } = await import("@/lib/fancircle/fanInterests");
    const next = unseenPosts([post("g1", "a", 9), post("g1", "b", 9), post("g2", "c", 4), post("g3", "c", 2)], new Set(["a"]));
    expect(next.map(p => p.highlight.id)).toEqual(["b", "c"]);
    expect(next[0]?.key).toBe("g1~b");
  });
  it("shows the most talked-about new clips first", async () => {
    const { unseenPosts } = await import("@/lib/fancircle/fanInterests");
    const next = unseenPosts([post("g1", "a", 2), post("g2", "b", 11), post("g3", "c", 6), post("g4", "d", 8)], new Set(), 3);
    expect(next.map(p => p.highlight.id)).toEqual(["b", "d", "c"]);
  });
});
