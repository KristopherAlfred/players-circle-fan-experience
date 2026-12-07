import { expect, it } from "vitest";
import { compactCount, sampleComments, sampleEngagement } from "@/lib/fancircle/sampleEngagement";
import { freshViral } from "@/lib/fancircle/fanInterests";

it("shows the same sample totals for a post on every visit, in the thousands", () => {
  const a = sampleEngagement("highlight-CFB-401"), again = sampleEngagement("highlight-CFB-401");
  expect(a).toEqual(again);
  expect(a.likes).toBeGreaterThanOrEqual(1200);
  expect(a.comments).toBeLessThan(a.likes);
  expect(a.shares).toBeLessThan(a.likes);
  expect(sampleEngagement("highlight-CFB-402")).not.toEqual(a);
});

it("shortens large counts", () => {
  expect(compactCount(950)).toBe("950");
  expect(compactCount(1240)).toBe("1.2K");
  expect(compactCount(48300)).toBe("48.3K");
  expect(compactCount(12000)).toBe("12K");
  expect(compactCount(1_250_000)).toBe("1.3M");
});

it("gives each post a few different sample comments", () => {
  const comments = sampleComments("post-1");
  expect(comments).toHaveLength(18);
  expect(new Set(comments.map(c => c.text)).size).toBe(18);
  expect(sampleComments("post-1")).toEqual(comments);
});

it("always keeps the most talked-about highlights and varies the rest", () => {
  const posts = [1, 9, 4, 7, 2, 8].map(buzz => ({ buzz }));
  const picked = freshViral(posts, 4, list => [...list].reverse());
  expect(picked.map(p => p.buzz)).toEqual([9, 8, 1, 2]);
});

it("lists the State Farm, Dr Pepper and DICK'S sponsored cards first, in that order", async () => {
  const { DISCOVERY_EVENTS, sponsorsInOrder } = await import("@/lib/fancircle/eventDiscovery");
  expect(DISCOVERY_EVENTS.filter(e => e.kind === "premium").slice(0, 3).map(e => e.id)).toEqual(["travis-kelce-meet-and-greet", "baylor-watch-party", "kyrie-irving-shoe-giveaway"]);
  expect(sponsorsInOrder([{ id: "x" }, { id: "kyrie-irving-shoe-giveaway" }, { id: "travis-kelce-meet-and-greet" }]).map(e => e.id)).toEqual(["travis-kelce-meet-and-greet", "kyrie-irving-shoe-giveaway", "x"]);
});
