import { gameTimeET, liveFirst, liveNow, matchupTitle, playoffRound, searchTicketGames, tickerPlayoffGames, ticketSportConnected, ticketSportMatches, toGame } from "./scores";

const event = (id: string, state: string, date: string, note?: string, home = "MIA") => ({
  id, date, status: { type: { state, shortDetail: "" } },
  competitions: [{ notes: note ? [{ headline: note }] : [], competitors: [{ homeAway: "home", team: { abbreviation: home, displayName: "Miami Hurricanes", location: "Miami" } }, { homeAway: "away", team: { abbreviation: home === "TBD" ? "TBD" : "TTU", displayName: "Texas Tech Red Raiders", location: "Texas Tech" } }] }],
});
const NOTE = "College Football Playoff Quarterfinal at the Goodyear Cotton Bowl Classic";

describe("featured playoff game", () => {
  it("names the playoff round only for playoff games", () => {
    expect(playoffRound(NOTE)).toBe("Quarterfinal");
    expect(playoffRound("College Football Playoff National Championship")).toBe("National Championship");
    expect(playoffRound("Rose Bowl Game")).toBeNull();
    expect(playoffRound(undefined)).toBeNull();
  });
  it("keeps the game's own id, short team names and note", () => {
    const g = toGame("CFB", event("401874298", "pre", "2026-12-31T20:00Z", NOTE));
    expect(g.eventId).toBe("401874298");
    expect(g.home.short).toBe("Miami");
    expect(g.note).toBe(NOTE);
  });
  it("words kickoff in Eastern time", () => {
    expect(gameTimeET("2026-12-31T20:00Z")).toBe("Thu, Dec 31 • 3:00 PM ET");
    expect(gameTimeET(undefined)).toBe("Time to be announced");
  });
  it("lists playoff games with a known team until three days after they finish", () => {
    const now = Date.parse("2027-01-05T00:00Z");
    const games = [
      toGame("CFB", event("1", "pre", "2027-01-09T20:00Z", NOTE)),
      toGame("CFB", event("2", "post", "2026-12-31T20:00Z", NOTE)),
      toGame("CFB", event("3", "post", "2027-01-03T20:00Z", NOTE)),
      toGame("CFB", event("4", "pre", "2027-01-09T20:00Z", NOTE, "TBD")),
      toGame("CFB", event("5", "pre", "2027-01-09T20:00Z", "Rose Bowl Game")),
    ];
    expect(tickerPlayoffGames(games, now).map((g) => g.eventId)).toEqual(["1", "3"]);
  });
});

describe("shared scores", () => {
  it("asks once for screens that open together, reuses a recent answer, and asks again on refresh", async () => {
    const { loadScores } = await import("./scores");
    const real = globalThis.fetch;
    let asked = 0;
    globalThis.fetch = (async () => {
      asked += 1;
      return { ok: true, json: async () => ({ events: [] }) };
    }) as unknown as typeof fetch;
    try {
      const [a, b] = await Promise.all([loadScores(), loadScores()]);
      const round = asked;
      expect(round).toBeGreaterThan(0);
      expect(a).toBe(b);
      await loadScores();
      expect(asked).toBe(round);
      await loadScores(true);
      expect(asked).toBe(round * 2);
    } finally {
      globalThis.fetch = real;
    }
  });
});

describe("tickets and live scores", () => {
  const pre = toGame("CFB", event("1", "pre", "2026-12-31T20:00Z", NOTE));
  const live = { ...toGame("NFL", event("2", "in", "2026-12-20T18:00Z")), home: { abbr: "KC", name: "Kansas City Chiefs", score: "7", short: "Kansas City" }, away: { abbr: "DEN", name: "Denver Broncos", score: "3", nick: "Broncos" } };
  it("shows only live games until the fan asks for all, and every game when none is live", () => {
    expect(liveNow([pre, live])).toEqual([live]);
    expect(liveNow([pre, live], true)).toEqual([pre, live]);
    expect(liveNow([pre])).toEqual([pre]);
  });
  it("gives every game in progress a live field, the fan's teams first", () => {
    const other = { ...live, id: "NBA-3", league: "NBA" as const, home: { ...live.home, name: "Boston Celtics" } };
    expect(liveFirst([pre, live, other], () => false)).toEqual([live, other]);
    expect(liveFirst([pre, live, other], (g) => g.home.name === "Boston Celtics")).toEqual([other, live]);
  });
  it("names college teams by school and pro teams by nickname, home first", () => {
    expect(matchupTitle(pre)).toBe("Miami vs Texas Tech");
    expect(matchupTitle(live)).toBe("Chiefs vs Broncos");
  });
  it("keeps NCAA to college games and never lists a sport the scores do not carry", () => {
    expect(ticketSportMatches("CFB", "NCAA")).toBe(true);
    expect(ticketSportMatches("NFL", "NCAA")).toBe(false);
    expect(ticketSportMatches("NFL", "All")).toBe(true);
    expect(ticketSportConnected("UFC")).toBe(false);
    expect(ticketSportConnected("NBA")).toBe(true);
  });
  it("finds only upcoming games, by team, sport or round", () => {
    expect(searchTicketGames([pre, live], "texas quarterfinal")).toEqual([pre]);
    expect(searchTicketGames([pre, live], "chiefs")).toEqual([]);
    expect(searchTicketGames([pre, live], "")).toEqual([]);
  });
});
