import { describe, expect, it } from "vitest";
import { circleAccessFor, homeCircleEvents, onlyHomeCircle, mainCircleId, teamAccessFor } from "@/lib/fancircle/homeCircle";
import { EVENT_TEAM_IDS } from "@/lib/fancircle/teamContent";
import { TEAM_PROFILES } from "@/lib/fancircle/teamCatalog";

const BAYLOR = "team-baylor-bears";
const lsu = TEAM_PROFILES.find(team => /^LSU/.test(team.name));

describe("verified fans belong to one circle", () => {
  it("lets a fan with no circle start verification for any team", () => {
    expect(teamAccessFor(null, BAYLOR)).toBe("verify");
    expect(circleAccessFor(null, mainCircleId(BAYLOR))).toBe("verify");
  });
  it("locks every other team once a fan is in the Baylor circle", () => {
    expect(lsu).toBeDefined();
    expect(teamAccessFor(BAYLOR, BAYLOR)).toBe("home");
    expect(teamAccessFor(BAYLOR, lsu!.id)).toBe("locked");
    expect(circleAccessFor(BAYLOR, mainCircleId(lsu!.id))).toBe("locked");
    expect(circleAccessFor(BAYLOR, "football-fans")).toBe("locked");
    expect(TEAM_PROFILES.filter(team => teamAccessFor(BAYLOR, team.id) !== "locked").map(team => team.id)).toEqual([BAYLOR]);
  });
  it("keeps the fan's own circle and their team's other communities open", () => {
    expect(circleAccessFor(BAYLOR, mainCircleId(BAYLOR))).toBe("home");
    expect(circleAccessFor(BAYLOR, "baylor")).toBe("open");
  });
  it("shows a Baylor fan only Baylor events", () => {
    const events = homeCircleEvents(BAYLOR);
    expect(events.length).toBeGreaterThan(0);
    expect(events.slice(1).every(event => EVENT_TEAM_IDS[event.id]?.includes(BAYLOR))).toBe(true);
    const other = new Set(homeCircleEvents(lsu!.id).map(event => event.id));
    expect(events.some(event => other.has(event.id))).toBe(false);
  });
  it("drops every non-Baylor event from any list a Baylor fan sees", () => {
    const mixed = [{ id: "baylor-watch-party" }, { id: "preview-cowboys-watch-party" }, { id: "travis-kelce-meet-and-greet" }, { id: "team-party-team-baylor-bears" }];
    expect(onlyHomeCircle(BAYLOR, mixed).map(event => event.id)).toEqual(["baylor-watch-party", "team-party-team-baylor-bears"]);
    expect(onlyHomeCircle(null, mixed)).toEqual(mixed);
  });
});
