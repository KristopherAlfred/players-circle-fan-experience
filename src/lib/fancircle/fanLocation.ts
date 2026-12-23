// A fan's own location, turned on only when they tap the button and the browser grants it.
// Private: kept on this device, shown only on the fan's own profile, never on public profiles, search results or shared links.
import { useEffect, useState } from "react";

export type FanLocation = { lat: number; lng: number };

const CITIES: { name: string; state: string; lat: number; lng: number }[] = [
  { name: "Chicago", state: "IL", lat: 41.88, lng: -87.63 }, { name: "New York", state: "NY", lat: 40.71, lng: -74.01 },
  { name: "Los Angeles", state: "CA", lat: 34.05, lng: -118.24 }, { name: "Dallas", state: "TX", lat: 32.78, lng: -96.8 },
  { name: "Houston", state: "TX", lat: 29.76, lng: -95.37 }, { name: "Austin", state: "TX", lat: 30.27, lng: -97.74 },
  { name: "Waco", state: "TX", lat: 31.55, lng: -97.15 }, { name: "San Antonio", state: "TX", lat: 29.42, lng: -98.49 },
  { name: "Atlanta", state: "GA", lat: 33.75, lng: -84.39 }, { name: "Miami", state: "FL", lat: 25.76, lng: -80.19 },
  { name: "Orlando", state: "FL", lat: 28.54, lng: -81.38 }, { name: "Tampa", state: "FL", lat: 27.95, lng: -82.46 },
  { name: "Philadelphia", state: "PA", lat: 39.95, lng: -75.17 }, { name: "Pittsburgh", state: "PA", lat: 40.44, lng: -80 },
  { name: "Boston", state: "MA", lat: 42.36, lng: -71.06 }, { name: "Washington", state: "DC", lat: 38.91, lng: -77.04 },
  { name: "Charlotte", state: "NC", lat: 35.23, lng: -80.84 }, { name: "Nashville", state: "TN", lat: 36.16, lng: -86.78 },
  { name: "New Orleans", state: "LA", lat: 29.95, lng: -90.07 }, { name: "Detroit", state: "MI", lat: 42.33, lng: -83.05 },
  { name: "Cleveland", state: "OH", lat: 41.5, lng: -81.69 }, { name: "Columbus", state: "OH", lat: 39.96, lng: -83 },
  { name: "Cincinnati", state: "OH", lat: 39.1, lng: -84.51 }, { name: "Indianapolis", state: "IN", lat: 39.77, lng: -86.16 },
  { name: "Milwaukee", state: "WI", lat: 43.04, lng: -87.91 }, { name: "Minneapolis", state: "MN", lat: 44.98, lng: -93.27 },
  { name: "Kansas City", state: "MO", lat: 39.1, lng: -94.58 }, { name: "St. Louis", state: "MO", lat: 38.63, lng: -90.2 },
  { name: "Denver", state: "CO", lat: 39.74, lng: -104.99 }, { name: "Phoenix", state: "AZ", lat: 33.45, lng: -112.07 },
  { name: "Las Vegas", state: "NV", lat: 36.17, lng: -115.14 }, { name: "Salt Lake City", state: "UT", lat: 40.76, lng: -111.89 },
  { name: "Seattle", state: "WA", lat: 47.61, lng: -122.33 }, { name: "Portland", state: "OR", lat: 45.52, lng: -122.68 },
  { name: "San Francisco", state: "CA", lat: 37.77, lng: -122.42 }, { name: "San Diego", state: "CA", lat: 32.72, lng: -117.16 },
  { name: "Sacramento", state: "CA", lat: 38.58, lng: -121.49 }, { name: "Oklahoma City", state: "OK", lat: 35.47, lng: -97.52 },
  { name: "Memphis", state: "TN", lat: 35.15, lng: -90.05 }, { name: "Baltimore", state: "MD", lat: 39.29, lng: -76.61 },
];

const km = (a: FanLocation, b: FanLocation) => {
  const rad = (d: number) => d * Math.PI / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};

/** The closest city FanCircle knows within about 100 miles, or null when the fan is far from all of them. Worked out on the device; nothing is sent anywhere. */
export function nearestCity(at: FanLocation): { name: string; state: string } | null {
  const closest = CITIES.map(city => ({ city, far: km(at, city) })).sort((a, b) => a.far - b.far)[0];
  return closest && closest.far <= 160 ? { name: closest.city.name, state: closest.city.state } : null;
}

/** What the fan sees on their own profile. */
export function locationLabel(at: FanLocation): string {
  const city = nearestCity(at);
  return city ? `Near ${city.name}, ${city.state}` : "Location on";
}

/** Keeps only a rough area (about a mile), never an exact spot. */
export const roughLocation = (lat: number, lng: number): FanLocation => ({ lat: Math.round(lat * 100) / 100, lng: Math.round(lng * 100) / 100 });

const KEY = "fancircle-location", CHANGED = "fancircle-location-change";
export function readLocation(raw: string | null): FanLocation | null {
  try {
    const value: unknown = JSON.parse(raw ?? "null");
    if (value && typeof value === "object" && "lat" in value && "lng" in value && typeof value.lat === "number" && typeof value.lng === "number"
      && Math.abs(value.lat) <= 90 && Math.abs(value.lng) <= 180) return { lat: value.lat, lng: value.lng };
  } catch { /* unreadable: treat as off */ }
  return null;
}
export function turnOffLocation() { localStorage.removeItem(KEY); localStorage.removeItem("fancircle-near-me"); window.dispatchEvent(new Event(CHANGED)); }

const NEAR = "fancircle-near-me";
/** The fan agreed to send their rough area to Google for places nearby. Separate from having location on, which stays on the device. */
export const agreeNearMe = () => { try { localStorage.setItem(NEAR, "yes"); } catch { /* Asked again next time. */ } };
export function nearMe(): FanLocation | null { try { return localStorage.getItem(NEAR) === "yes" ? readLocation(localStorage.getItem(KEY)) : null; } catch { return null; } }
export type LocationResult = { ok: true; location: FanLocation } | { ok: false; reason: "denied" | "unavailable" };
/** Asks the browser for the fan's location. Call only from a tap on a clearly labelled button. */
export function turnOnLocation(): Promise<LocationResult> {
  return new Promise(resolve => {
    if (typeof navigator === "undefined" || !navigator.geolocation) { resolve({ ok: false, reason: "unavailable" }); return; }
    navigator.geolocation.getCurrentPosition(
      position => {
        const location = roughLocation(position.coords.latitude, position.coords.longitude);
        localStorage.setItem(KEY, JSON.stringify(location)); window.dispatchEvent(new Event(CHANGED));
        resolve({ ok: true, location });
      },
      error => resolve({ ok: false, reason: error.code === error.PERMISSION_DENIED ? "denied" : "unavailable" }),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 },
    );
  });
}

/** The saved location, or null when it is off (and before the device has been read). */
export function useFanLocation(): FanLocation | null {
  const [value, setValue] = useState<FanLocation | null>(null);
  useEffect(() => {
    const read = () => setValue(readLocation(localStorage.getItem(KEY)));
    read();
    window.addEventListener(CHANGED, read);
    return () => window.removeEventListener(CHANGED, read);
  }, []);
  return value;
}

export const LOCATION_PRIVATE_NOTE = "Private. Only you can see your location, on your own profile.";
export const locationProblem = (reason: "denied" | "unavailable") => reason === "denied"
  ? "Location is blocked for this site. Allow it in your browser or phone settings, then try again."
  : "We couldn't find your location right now. You can turn it on later in Profile.";
