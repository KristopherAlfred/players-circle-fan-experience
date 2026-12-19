import { describe, expect, it } from "bun:test";
import { pageFor, pathOf, toOf } from "./peek";

describe("hold preview", () => {
  it("writes a destination as one path", () => {
    expect(pathOf("/tickets")).toBe("/tickets");
    expect(pathOf({ pathname: "/team/[id]", params: { id: "kc chiefs" } })).toBe("/team/kc%20chiefs");
    expect(pathOf({ pathname: "/discover", params: { show: "Where to Watch" } })).toBe("/discover?show=Where%20to%20Watch");
  });
  it("finds the page a path opens, with what it needs", () => {
    expect(pageFor("/discover?show=Where%20to%20Watch")).toEqual({ page: "discover", params: { show: "Where to Watch" } });
    expect(pageFor("/team/chiefs")).toEqual({ page: "team", params: { id: "chiefs" } });
    expect(pageFor("/game/NFL/401/events")).toEqual({ page: "gameEvents", params: { league: "NFL", id: "401" } });
  });
  it("shows nothing for the feed's reels, Home or a link out of the app", () => {
    expect(pageFor("/reels")).toBeNull();
    expect(pageFor("/")).toBeNull();
    expect(pageFor("https://seatgeek.com")).toBeNull();
  });
  it("reads a path only from a handler that names one", () => {
    expect(toOf(Object.assign(() => {}, { to: "/map" }))).toBe("/map");
    expect(toOf(() => {})).toBeUndefined();
  });
});
