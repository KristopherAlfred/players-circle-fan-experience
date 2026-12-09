import { describe, expect, it } from "vitest";
import { locationLabel, nearestCity, readLocation, roughLocation } from "@/lib/fancircle/fanLocation";

describe("private fan location", () => {
  it("keeps only a rough area, never the exact spot", () => {
    expect(roughLocation(41.878113, -87.629799)).toEqual({ lat: 41.88, lng: -87.63 });
  });
  it("names the nearest city for the fan's own profile", () => {
    expect(nearestCity({ lat: 41.9, lng: -87.7 })).toEqual({ name: "Chicago", state: "IL" });
    expect(locationLabel({ lat: 33.8, lng: -84.4 })).toBe("Near Atlanta, GA");
  });
  it("does not guess a city when the fan is far from every known one", () => {
    expect(nearestCity({ lat: 64.84, lng: -147.72 })).toBeNull();
    expect(locationLabel({ lat: 64.84, lng: -147.72 })).toBe("Location on");
  });
  it("treats missing or broken saved data as location off", () => {
    expect(readLocation(null)).toBeNull();
    expect(readLocation("{oops")).toBeNull();
    expect(readLocation('{"lat":"41","lng":-87}')).toBeNull();
    expect(readLocation('{"lat":41.88,"lng":-87.63}')).toEqual({ lat: 41.88, lng: -87.63 });
  });
});
