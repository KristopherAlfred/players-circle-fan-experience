import { expect, test } from "bun:test";

import type { Post } from "./highlights";
import { queueReels, queuedReels } from "./reels";

const post = (id: string, video?: string): Post => ({ key: id, gameId: id, league: "NFL", date: "2026-12-13", teamName: "A", opponent: "B", result: "W 1-0", buzz: 1, clip: { id, title: "t", video } });

test("the viewer opens on the video that was tapped and keeps the feed's order", () => {
  queueReels([post("a", "v"), post("b", "v"), post("c", "v")], "b");
  expect(queuedReels().start).toBe(1);
  expect(queuedReels().posts.map((p) => p.key)).toEqual(["a", "b", "c"]);
});

test("posts with nothing to play are left out, and an unknown video opens the first", () => {
  queueReels([post("a"), post("b", "v"), post("c", "v")], "c");
  expect(queuedReels().posts.map((p) => p.key)).toEqual(["b", "c"]);
  expect(queuedReels().start).toBe(1);
  queueReels([post("b", "v")], "gone");
  expect(queuedReels().start).toBe(0);
});
