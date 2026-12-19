import { expect, test } from "bun:test";

import { cardEvery, pickStandout, unseen, viralFirst, type Post } from "./highlights";

const post = (id: string, buzz: number): Post => ({ key: id, gameId: id, league: "NFL", date: "2026-12-13", teamName: "A", opponent: "B", result: "W 1-0", buzz, clip: { id, title: "t", video: "https://x/v.mp4" } });

test("the most talked-about clip leads and no clip repeats", () => {
  expect(viralFirst([post("a", 2), post("b", 9), post("a", 2)]).map((p) => p.clip.id)).toEqual(["b", "a"]);
});
test("only new clips are added to a feed", () => {
  expect(unseen([post("a", 1), post("c", 1)], [post("a", 1)]).map((p) => p.clip.id)).toEqual(["c"]);
});
test("one event card follows every six videos", () => {
  const mixed = cardEvery([1, 2, 3, 4, 5, 6, 7], ["card"]);
  expect(mixed).toEqual([1, 2, 3, 4, 5, 6, "card", 7]);
});
test("a playable big play beats an interview and an unplayable clip", () => {
  const best = pickStandout([{ id: "1", title: "Coach talks after the win", video: "v" }, { id: "2", title: "Game-winning hail mary", video: "v" }, { id: "3", title: "Walk-off wins it" }]);
  expect(best?.id).toBe("2");
});
