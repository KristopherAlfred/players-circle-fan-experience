import { afterEach, describe, expect, it, vi } from "vitest";
import { placesReady, searchPlaces } from "@/lib/fancircle/venues.server";
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
const place = (i: number) => ({ id: `p${i}`, displayName: { text: `Place ${i}` }, rating: 3 + i / 10, userRatingCount: 500, photos: [{ name: `places/p${i}/photos/x`, authorAttributions: [{ displayName: "Ana" }] }] });
describe("Google Places", () => {
  it("uses the company's own key, finds places near the fan and pays for six photos at most", async () => {
    vi.stubEnv("GOOGLE_PLACES_API_KEY", "own"); const f = vi.fn(async (url: string, _init?: RequestInit) => new Response(JSON.stringify(url.includes("searchText") ? { places: Array.from({ length: 10 }, (_, i) => place(i)) } : { photoUri: "https://photo" }))); vi.stubGlobal("fetch", f);
    const found = await searchPlaces({ kind: "food", query: "wings", city: "Chicago", beside: "", near: { lat: 41.88, lng: -87.63 } });
    expect(found.map(v => v.name)).toEqual(["Place 9", "Place 8", "Place 7", "Place 6", "Place 5", "Place 4"]); expect(found[0]).toMatchObject({ photo: "https://photo", photoCredit: "Ana" }); expect(f).toHaveBeenCalledTimes(7);
    const [url, init] = f.mock.calls[0]!; expect(url).toBe("https://places.googleapis.com/v1/places:searchText"); expect(init!.headers).toMatchObject({ "X-Goog-Api-Key": "own" }); expect(JSON.parse(String(init!.body))).toMatchObject({ textQuery: "wings restaurant", locationBias: { circle: { center: { latitude: 41.88, longitude: -87.63 } } } }); expect(f.mock.calls[1]![0]).toMatch(/^https:\/\/places\.googleapis\.com\/v1\/places\/p\d\/photos\/x\/media/);
  });
  it("knows when nothing is set up", () => { for (const k of ["GOOGLE_PLACES_API_KEY", "LOVABLE_API_KEY", "GOOGLE_MAPS_API_KEY"]) vi.stubEnv(k, ""); expect(placesReady()).toBe(false); vi.stubEnv("GOOGLE_PLACES_API_KEY", "own"); expect(placesReady()).toBe(true); });
});
