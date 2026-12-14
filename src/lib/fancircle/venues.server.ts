// Restaurant and sports-bar lookups from Google Places, called only from server functions. Credentials never reach the browser.
import type { Venue, VenueDetail } from "./whereToWatch";

const GATEWAY = "https://connector-gateway.lovable.dev/google_maps";
const LIST_FIELDS = ["id", "displayName", "shortFormattedAddress", "formattedAddress", "location", "rating", "userRatingCount", "currentOpeningHours.openNow", "photos", "primaryTypeDisplayName", "googleMapsUri", "priceLevel"];
const DETAIL_FIELDS = [...LIST_FIELDS, "regularOpeningHours.weekdayDescriptions", "nationalPhoneNumber", "websiteUri", "outdoorSeating", "goodForGroups", "goodForWatchingSports", "reservable", "servesBeer", "servesCocktails", "liveMusic"];

function headers(extra: Record<string, string> = {}) {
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
    const r = await fetch(`${GATEWAY}/places/v1/${first.name}/media?maxWidthPx=900&skipHttpRedirect=true`, { headers: headers() });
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

/** Sports bars and restaurants for a city, optionally narrowed by what the fan typed. At most 12 places and 8 photos per lookup. */
export function searchVenues(city: string, query: string): Promise<Venue[]> {
  const text = query ? `${query} sports bar or restaurant in ${city}` : `sports bars in ${city}`;
  return remembered(`search|${text.toLowerCase()}`, 30, async () => {
    const r = await fetch(`${GATEWAY}/places/v1/places:searchText`, {
      method: "POST", headers: headers({ "Content-Type": "application/json", "X-Goog-FieldMask": LIST_FIELDS.map(f => `places.${f}`).join(",") }),
      body: JSON.stringify({ textQuery: text, pageSize: 12, languageCode: "en" }),
    });
    if (!r.ok) await fail(r);
    const places: any[] = (await r.json()).places ?? [];
    return Promise.all(places.map(async (place, i) => toVenue(place, i < 8 ? await photoOf(place) : { photo: null, photoCredit: null })));
  });
}

/** One place's public details from Google. Amenities are Google's listing, never a FanCircle game confirmation. */
export function venueDetail(id: string): Promise<VenueDetail> {
  return remembered(`detail|${id}`, 180, async () => {
    const r = await fetch(`${GATEWAY}/places/v1/places/${id}?languageCode=en`, { headers: headers({ "X-Goog-FieldMask": DETAIL_FIELDS.join(",") }) });
    if (!r.ok) await fail(r);
    const place = await r.json();
    const amenities = ([["goodForWatchingSports", "Good for watching sports"], ["goodForGroups", "Good for groups"], ["outdoorSeating", "Outdoor seating"], ["reservable", "Takes reservations"], ["servesBeer", "Beer"], ["servesCocktails", "Cocktails"], ["liveMusic", "Live music"]] as const)
      .filter(([key]) => place[key] === true).map(([, label]) => label);
    return { ...toVenue(place, await photoOf(place)), address: place.formattedAddress ?? place.shortFormattedAddress ?? "", hours: Array.isArray(place.regularOpeningHours?.weekdayDescriptions) ? place.regularOpeningHours.weekdayDescriptions.map(String) : [], phone: place.nationalPhoneNumber ?? null, website: place.websiteUri ?? null, amenities };
  });
}
