import { expect, it } from "vitest";
import { stepsBack, trackVisit, type PageVisit } from "@/lib/fancircle/backStack";

const visit = (stack: PageVisit[], path: string, index: number) => trackVisit(stack, path, index);

it("goes back to the previous page in one step, skipping tab changes on the current page", () => {
  let s = visit([], "/feed", 0);
  s = visit(s, "/teams/bulls", 1);
  s = visit(s, "/teams/bulls", 2); // Events tab
  s = visit(s, "/teams/bulls", 3); // Fans tab
  expect(stepsBack(s, 3)).toBe(-3);
  s = visit(s, "/feed", 0);
  expect(s).toEqual([{ path: "/feed", index: 0 }]);
  expect(stepsBack(s, 0)).toBeNull();
});

it("has no earlier page when a page was opened directly", () => {
  expect(stepsBack(visit([], "/teams/bulls", 0), 0)).toBeNull();
  expect(stepsBack(visit(visit([], "/teams/bulls", 0), "/teams/bulls", 1), 1)).toBeNull();
});

it("returns through each page that was opened, one page per step", () => {
  let s = visit([], "/feed", 0);
  s = visit(s, "/teams/bulls", 1);
  s = visit(s, "/games/NBA/1", 2);
  expect(stepsBack(s, 2)).toBe(-1);
  s = visit(s, "/teams/bulls", 1);
  expect(stepsBack(s, 1)).toBe(-1);
});
