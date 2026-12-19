import { expect, test } from "bun:test";

import { AT, carouselOffset, carouselSnap, mix } from "./carousel";

test("panels stand where the website puts them: front 212x312, sides 112x282 at 156px turned 49 degrees", () => {
  expect([mix(0, AT.width), mix(0, AT.height), mix(0, AT.x)]).toEqual([212, 312, 0]);
  expect([mix(1, AT.width), mix(1, AT.height), mix(1, AT.x), mix(1, AT.rotateY)]).toEqual([112, 282, 156, 49]);
  expect(mix(-0.5, AT.width)).toBe(162);
});

test("the loop has no end: a card's distance wraps the short way however far the carousel has turned", () => {
  expect(carouselOffset(0, 400, 4)).toBe(0);
  expect(carouselOffset(3, 0, 4)).toBe(-1);
  expect(carouselOffset(1, -1001, 4)).toBe(2);
});

test("a fast flick carries past several cards, a small nudge settles back", () => {
  expect(carouselSnap(0, 0.5, 6)).toBe(2);
  expect(carouselSnap(0, 0.1)).toBe(0);
  expect(carouselSnap(0, 0.3)).toBe(1);
});
