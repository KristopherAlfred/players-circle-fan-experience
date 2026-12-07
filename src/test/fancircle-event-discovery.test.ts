import { describe, expect, it } from "vitest";
import { findDiscoveryEvents } from "@/lib/fancircle/eventDiscovery";

describe("local event discovery", () => {
  it("shows Chicago's preview first without presenting Texas events as local", () => {
    const chicago = findDiscoveryEvents("", "Chicago").map(event => event.id);
    expect(chicago).toEqual([
      "preview-cowboys-watch-party",
      "preview-bulls-loop",
      "preview-cubs-terrace",
      "preview-hawks-pub",
    ]);
    expect(chicago).not.toContain("kyrie-irving-shoe-giveaway");
    expect(chicago).not.toContain("travis-kelce-meet-and-greet");
  });
  it("searches event titles within the selected city", () => {
    expect(findDiscoveryEvents("kyrie", "Dallas").map(event => event.id)).toEqual(["kyrie-irving-shoe-giveaway"]);
    expect(findDiscoveryEvents("kyrie", "Chicago")).toEqual([]);
  });
  it("shows only Los Angeles watch parties when that home location is selected", () => {
    const losAngeles = findDiscoveryEvents("", "Los Angeles", "community");
    expect(losAngeles.map(event => event.id)).toEqual(["preview-lakers-lounge"]);
    expect(losAngeles.every(event => event.city === "Los Angeles" && event.kind === "community")).toBe(true);
  });
  it("retains canonical event IDs when browsing every city", () => {
    expect(findDiscoveryEvents("travis", "All cities").map(event => event.id)).toEqual(["travis-kelce-meet-and-greet"]);
  });
});
