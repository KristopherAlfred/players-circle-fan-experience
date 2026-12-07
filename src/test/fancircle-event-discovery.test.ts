import { describe, expect, it } from "vitest";
import { findDiscoveryEvents } from "@/lib/fancircle/eventDiscovery";

describe("local event discovery", () => {
  it("shows Chicago's preview first without presenting Texas events as local", () => {
    expect(findDiscoveryEvents("", "Chicago").map(event => event.id)).toEqual(["preview-cowboys-watch-party"]);
  });
  it("searches event titles within the selected city", () => {
    expect(findDiscoveryEvents("kyrie", "Dallas").map(event => event.id)).toEqual(["kyrie-irving-shoe-giveaway"]);
    expect(findDiscoveryEvents("kyrie", "Chicago")).toEqual([]);
  });
  it("retains canonical event IDs when browsing every city", () => {
    expect(findDiscoveryEvents("travis", "All cities").map(event => event.id)).toEqual(["travis-kelce-meet-and-greet"]);
  });
});