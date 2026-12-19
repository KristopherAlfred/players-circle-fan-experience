import { expect, test } from "bun:test";

import { EVENTS, PLAYERS_EVENTS, PLAYERS_FILTERS, dayLabel, eventById, playersEventsIn, searchEvents, upcoming } from "./content";
import { searchGames, seatGeekUrl, sortGames, type Game } from "./scores";

test("Players Circle member events stay locked and out of general discovery", () => {
  expect(PLAYERS_EVENTS.length).toBeGreaterThan(0);
  expect(PLAYERS_EVENTS.every((e) => e.locked)).toBe(true);
  expect(EVENTS.some((e) => e.locked)).toBe(false);
  expect(eventById(PLAYERS_EVENTS[0].id)?.locked).toBe(true);
});

test("upcoming drops past days and puts the soonest first", () => {
  const base = EVENTS[0];
  const list = upcoming([{ ...base, id: "late", date: "2030-01-09" }, { ...base, id: "past", date: "2020-01-01" }, { ...base, id: "soon", date: "2030-01-02" }, { ...base, id: "open", date: null }], new Date(2030, 0, 1));
  expect(list.map((e) => e.id)).toEqual(["soon", "late", "open"]);
});

test("search matches every typed word; day labels read plainly", () => {
  expect(searchEvents(EVENTS, "cowboys watch").some((e) => e.id === "preview-cowboys-watch-party")).toBe(true);
  expect(searchEvents(EVENTS, "zzzz")).toEqual([]);
  expect(dayLabel("2026-12-20")).toBe("Sun, Dec 20");
  expect(dayLabel(null)).toBe("Date to be announced");
});

test("live games sort first and tickets point to SeatGeek", () => {
  const g = (id: string, state: string): Game => ({ id, league: "NBA", state, detail: "", home: { abbr: "BOS", name: "Boston Celtics", score: "" }, away: { abbr: "NYK", name: "New York Knicks", score: "" } });
  expect(sortGames([g("a", "post"), g("b", "pre"), g("c", "in")]).map((x) => x.id)).toEqual(["c", "b", "a"]);
  expect(searchGames([g("a", "pre")], "celtics nba").length).toBe(1);
  expect(seatGeekUrl("Boston Celtics", "New York Knicks")).toBe("https://seatgeek.com/search?search=Boston%20Celtics%20New%20York%20Knicks");
});

test("All keeps every Players Circle event and each chip only narrows", () => {
  expect(playersEventsIn("All")).toEqual(PLAYERS_EVENTS);
  const chips = PLAYERS_FILTERS.filter((f) => f !== "All");
  const split = chips.flatMap((f) => playersEventsIn(f).map((e) => e.id));
  // Every event sits under exactly one chip, and every event stays locked.
  expect([...split].sort()).toEqual(PLAYERS_EVENTS.map((e) => e.id).sort());
  expect(PLAYERS_EVENTS.every((e) => e.locked)).toBe(true);
});
