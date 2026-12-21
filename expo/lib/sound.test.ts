import { expect, test } from "bun:test";

import { setSound, soundOn } from "./sound";

test("videos start silent", () => {
  expect(soundOn()).toBe(false);
});

test("turning sound on for one video turns it on for every video, until it is turned off", () => {
  setSound(true);
  expect(soundOn()).toBe(true);
  setSound(false);
  expect(soundOn()).toBe(false);
});
