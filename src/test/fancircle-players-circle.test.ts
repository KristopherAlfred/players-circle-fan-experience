import { expect, it } from "vitest";
import { SPONSORED_EVENT_PREVIEWS } from "@/lib/circleEvents/sponsoredEventPreviews";
import { athleteEvents, PC_FILTERS, PLAYERS_CIRCLE_ATHLETES, playersCircleEvents } from "@/lib/fancircle/playersCircleAthletes";

it("keeps every sponsored card on the Players Circle tab, with Travis Kelce, Dr Pepper and DICK'S first", () => {
  const all = playersCircleEvents("All");
  expect(all).toHaveLength(SPONSORED_EVENT_PREVIEWS.length);
  expect(all.slice(0, 3).map(e => e.id)).toEqual(["travis-kelce-meet-and-greet", "baylor-watch-party", "kyrie-irving-shoe-giveaway"]);
});

it("puts each sponsored card under exactly one chip", () => {
  const split = PC_FILTERS.filter(f => f !== "All").flatMap(f => playersCircleEvents(f).map(e => e.id));
  expect([...split].sort()).toEqual(SPONSORED_EVENT_PREVIEWS.map(e => e.id).sort());
  expect(playersCircleEvents("Giveaways").map(e => e.id)).toEqual(["kyrie-irving-shoe-giveaway"]);
});

it("only lists athletes that have a real sponsored card", () => {
  for (const athlete of PLAYERS_CIRCLE_ATHLETES) expect(athleteEvents(athlete).length).toBe(athlete.eventIds.length);
});
