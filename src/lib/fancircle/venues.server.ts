// Restaurant and sports-bar lookups from Google Places, called only from server functions. Credentials never reach the browser.
import { rankVenues, type Venue, type VenueDetail } from "./whereToWatch";

const GATEWAY = "https://connector-gateway.lovable.dev/google_maps";
/** The company's own Google key when the server has one, otherwise Lovable's Google Maps connector. */
const base = () => process.env["GOOGLE_PLACES_API_KEY"] ? "https://places.googleapis.com/v1" : `${GATEWAY}/places/v1`;
const LIST_FIELDS = ["id", "displayName", "shortFormattedAddress", "formattedAddress", "location", "rating", "userRatingCount", "currentOpeningHours.openNow", "photos", "primaryTypeDisplayName", "googleMapsUri", "priceLevel"];
const DETAIL_FIELDS = [...LIST_FIELDS, "regularOpeningHours.weekdayDescriptions", "nationalPhoneNumber", "websiteUri", "outdoorSeating", "goodForGroups", "goodForWatchingSports", "reservable", "servesBeer", "servesCocktails", "liveMusic"];

function headers(extra: Record<string, string> = {}) {
  const own = process.env["GOOGLE_PLACES_API_KEY"]; if (own) return { "X-Goog-Api-Key": own, ...extra };
  const lovable = process.env["LOVABLE_API_KEY"], maps = process.env["GOOGLE_MAPS_API_KEY"];
  if (!lovable || !maps) throw new Error("Missing Google Maps connector credentials");
  return { Authorization: `Bearer ${lovable}`, "X-Connection-Api-Key": maps, ...extra };
}
async function fail(response: Response): Promise<never> {
  const body = await response.text();
  console.error(`Google Places request failed [${response.status}]: ${body.slice(0, 600)}`);
  throw new Error(`Google Places request failed [${response.status}]`);
}

// Repeated lookups are remembered for a while so the same city is not paid for twice.
const cache = new Map<string, { until: number; value: unknown }>();
async function remembered<T>(key: string, minutes: number, load: () => Promise<T>): Promise<T> {
  const found = cache.get(key);
  if (found && found.until > Date.now()) return found.value as T;
  const value = await load();
  if (cache.size > 300) cache.clear();
  cache.set(key, { until: Date.now() + minutes * 60_000, value });
  return value;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
async function photoOf(place: any): Promise<{ photo: string | null; photoCredit: string | null }> {
  const first = place.photos?.[0];
  if (!first?.name) return { photo: null, photoCredit: null };
  try {
    const r = await fetch(`${base()}/${first.name}/media?maxWidthPx=900&skipHttpRedirect=true`, { headers: headers() });
    if (!r.ok) return { photo: null, photoCredit: null };
    const d = await r.json();
    return { photo: typeof d.photoUri === "string" ? d.photoUri : null, photoCredit: first.authorAttributions?.[0]?.displayName ?? null };
  } catch { return { photo: null, photoCredit: null }; }
}
const PRICE: Record<string, string> = { PRICE_LEVEL_INEXPENSIVE: "$", PRICE_LEVEL_MODERATE: "$$", PRICE_LEVEL_EXPENSIVE: "$$$", PRICE_LEVEL_VERY_EXPENSIVE: "$$$$" };
function toVenue(place: any, media: { photo: string | null; photoCredit: string | null }): Venue {
  return {
    id: String(place.id), name: place.displayName?.text ?? "Unnamed place", address: place.shortFormattedAddress ?? place.formattedAddress ?? "",
    kind: place.primaryTypeDisplayName?.text ?? null,
    location: typeof place.location?.latitude === "number" ? { lat: place.location.latitude, lng: place.location.longitude } : null,
    rating: typeof place.rating === "number" ? place.rating : null, ratingCount: typeof place.userRatingCount === "number" ? place.userRatingCount : null,
    openNow: typeof place.currentOpeningHours?.openNow === "boolean" ? place.currentOpeningHours.openNow : null,
    mapsUrl: place.googleMapsUri ?? null, price: PRICE[String(place.priceLevel)] ?? null, ...media,
  };
}

/** Sports bars and restaurants for a city, optionally narrowed by what the fan typed. At most 12 places, one photo each, per lookup. */
export function searchVenues(city: string, query: string): Promise<Venue[]> {
  const text = query ? `${query} sports bar or restaurant in ${city}` : `sports bars in ${city}`;
  return remembered(`search|${text.toLowerCase()}`, 30, async () => {
    const r = await fetch(`${base()}/places:searchText`, {
      method: "POST", headers: headers({ "Content-Type": "application/json", "X-Goog-FieldMask": LIST_FIELDS.map(f => `places.${f}`).join(",") }),
      body: JSON.stringify({ textQuery: text, pageSize: 12, languageCode: "en" }),
    });
    if (!r.ok) await fail(r);
    const places: any[] = (await r.json()).places ?? [];
    return Promise.all(places.map(async place => toVenue(place, await photoOf(place))));
  });
}

/** Whether this server has Google credentials at all; asks Google nothing. */
export const placesReady = () => !!process.env["GOOGLE_PLACES_API_KEY"] || !!(process.env["LOVABLE_API_KEY"] && process.env["GOOGLE_MAPS_API_KEY"]);
export type PlaceAsk = { kind: "food" | "stay"; query: string; city: string; beside: string; near: { lat: number; lng: number } | null };
/** Any kind of food, or hotels: beside a named place, around the fan's rough area, or anywhere in a city. */
export function searchPlaces(ask: PlaceAsk): Promise<Venue[]> {
  const what = ask.query ? ask.kind === "stay" ? `${ask.query} hotels` : `${ask.query} restaurant` : ask.kind === "stay" ? "hotels" : "restaurants";
  const text = ask.near ? what : `${what} ${ask.beside ? `near ${ask.beside}, ` : "in "}${ask.city}`;
  const area = ask.near ? { locationBias: { circle: { center: { latitude: ask.near.lat, longitude: ask.near.lng }, radius: 6000 } } } : {};
  return remembered(`places|${text.toLowerCase()}|${ask.near ? `${ask.near.lat},${ask.near.lng}` : ""}`, 30, async () => {
    const r = await fetch(`${base()}/places:searchText`, {
      method: "POST", headers: headers({ "Content-Type": "application/json", "X-Goog-FieldMask": LIST_FIELDS.map(f => `places.${f}`).join(",") }),
      body: JSON.stringify({ textQuery: text, pageSize: 12, languageCode: "en", ...area, ...(ask.kind === "stay" ? { includedType: "lodging" } : {}) }),
    });
    if (!r.ok) await fail(r);
    const places: any[] = (await r.json()).places ?? [];
    // Google bills every photo, so only the six best places, which are all that is shown, get one.
    const byId = new Map(places.map(p => [String(p.id), p])), best = rankVenues(places.map(p => toVenue(p, { photo: null, photoCredit: null }))).slice(0, 6);
    return Promise.all(best.map(async ({ venue }) => ({ ...venue, ...(await photoOf(byId.get(venue.id))) })));
  });
}

/** One place's public details from Google. Amenities are Google's listing, never a FanCircle game confirmation. */
export function venueDetail(id: string): Promise<VenueDetail> {
  return remembered(`detail|${id}`, 180, async () => {
    const r = await fetch(`${base()}/places/${id}?languageCode=en`, { headers: headers({ "X-Goog-FieldMask": DETAIL_FIELDS.join(",") }) });
    if (!r.ok) await fail(r);
    const place = await r.json();
    const amenities = ([["goodForWatchingSports", "Good for watching sports"], ["goodForGroups", "Good for groups"], ["outdoorSeating", "Outdoor seating"], ["reservable", "Takes reservations"], ["servesBeer", "Beer"], ["servesCocktails", "Cocktails"], ["liveMusic", "Live music"]] as const)
      .filter(([key]) => place[key] === true).map(([, label]) => label);
    return { ...toVenue(place, await photoOf(place)), address: place.formattedAddress ?? place.shortFormattedAddress ?? "", hours: Array.isArray(place.regularOpeningHours?.weekdayDescriptions) ? place.regularOpeningHours.weekdayDescriptions.map(String) : [], phone: place.nationalPhoneNumber ?? null, website: place.websiteUri ?? null, amenities };
  });
}
