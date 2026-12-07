import { describe, expect, it } from "vitest";
import { DISCOVERY_EVENTS, filterDiscoveryEvents, findDiscoveryEvents } from "@/lib/fancircle/eventDiscovery";

describe("local event discovery", () => {
  it("shows Chicago's preview first without presenting Texas events as local", () => {
    const chicago = findDiscoveryEvents("", "Chicago").map(event => event.id);
    expect(chicago[0]).toBe("preview-cowboys-watch-party");
    expect(findDiscoveryEvents("", "Chicago").every(event => event.city === "Chicago")).toBe(true);
    expect(chicago).not.toContain("kyrie-irving-shoe-giveaway");
    expect(chicago).not.toContain("travis-kelce-meet-and-greet");
  });
  it("searches event titles within the selected city", () => {
    expect(findDiscoveryEvents("kyrie", "Dallas").map(event => event.id)).toEqual(["kyrie-irving-shoe-giveaway"]);
    expect(findDiscoveryEvents("kyrie", "Chicago")).toEqual([]);
  });
  it("shows only Los Angeles watch parties when that home location is selected", () => {
    const losAngeles = findDiscoveryEvents("", "Los Angeles", "community");
    expect(losAngeles.map(event => event.id)).toContain("preview-lakers-lounge");
    expect(losAngeles.every(event => event.city === "Los Angeles" && event.kind === "community")).toBe(true);
  });
  it("retains canonical event IDs when browsing every city", () => {
    expect(findDiscoveryEvents("travis", "All cities").map(event => event.id)).toEqual(["travis-kelce-meet-and-greet"]);
  });
});

describe("Home watch-party and local-event rails", () => {
  const homeSplit = (city: string) => {
    const community = findDiscoveryEvents("", city, "community");
    return {
      watchParties: community.filter(event => event.isWatchParty),
      localEvents: community.filter(event => !event.isWatchParty),
    };
  };

  it("splits Chicago's community previews into watch parties and local events", () => {
    const { watchParties, localEvents } = homeSplit("Chicago");
    expect(watchParties.map(event => event.id)).toContain("preview-cowboys-watch-party");
    expect(localEvents.map(event => event.id)).toContain("preview-chicago-sunrise-5k");
    expect(localEvents.every(event => !event.isWatchParty)).toBe(true);
    expect(watchParties.every(event => event.isWatchParty)).toBe(true);
  });

  it("keeps the two Home rails disjoint and inside the selected city", () => {
    const { watchParties, localEvents } = homeSplit("Chicago");
    const watchPartyIds = new Set(watchParties.map(event => event.id));
    expect(localEvents.every(event => !watchPartyIds.has(event.id))).toBe(true);
    expect([...watchParties, ...localEvents].every(event => event.city === "Chicago" && event.kind === "community")).toBe(true);
  });
});

describe("connected Calendar, Explore and Map filters", () => {
  it("keeps every catalog ID unique across all three views", () => {
    expect(new Set(DISCOVERY_EVENTS.map(event => event.id)).size).toBe(DISCOVERY_EVENTS.length);
  });
  it("filters Free only to explicitly free events", () => {
    const events = filterDiscoveryEvents({ freeOnly: true });
    expect(events.every(event => event.isFree === true)).toBe(true);
    expect(events.map(event => event.id)).toContain("damian-lillard-dallas-meet-and-greet");
    expect(events.map(event => event.id)).not.toContain("travis-kelce-meet-and-greet");
  });
  it("filters Watch Parties across public and premium previews", () => {
    const events = filterDiscoveryEvents({ watchPartiesOnly: true });
    expect(events.every(event => event.isWatchParty)).toBe(true);
    expect(events.map(event => event.id)).toContain("baylor-watch-party");
  });
  it("filters Restaurants without implying live venue availability", () => {
    const events = filterDiscoveryEvents({ restaurantsOnly: true });
    expect(events.length).toBeGreaterThan(0);
    expect(events.every(event => event.isRestaurant)).toBe(true);
    expect(events.every(event => /not confirmed|pending/.test(event.status.toLowerCase()))).toBe(true);
  });
  it("filters the Baylor team to its canonical Players Circle preview", () => {
    expect(filterDiscoveryEvents({ team: "Baylor Bears" }).map(event => event.id)).toEqual(["baylor-watch-party"]);
  });
  it("filters Tennis independently from league sports", () => {
    expect(filterDiscoveryEvents({ sport: "Tennis" }).map(event => event.id)).toEqual(["sloane-stephens-tennis-clinic"]);
  });
  it("filters the selected calendar day", () => {
    const day = filterDiscoveryEvents({ date: "2026-12-08" });
    expect(day.map(event => event.id)).toContain("preview-bulls-loop");
    expect(day.every(event => event.date === "2026-12-08")).toBe(true);
  });
  it("shows Players Circle previews without relabeling them as public", () => {
    const events = filterDiscoveryEvents({ kind: "premium" });
    expect(events.length).toBe(6);
    expect(events.every(event => event.kind === "premium")).toBe(true);
  });
});
