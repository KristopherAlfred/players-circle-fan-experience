import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { isSiteUnlocked } from "@/lib/site-gate.server";
import { placesReady, searchPlaces, searchVenues, venueDetail } from "./venues.server";
import type { Venue, VenueDetail } from "./whereToWatch";

export type VenueSearchResult = { ok: true; venues: Venue[] } | { ok: false; venues: Venue[] };
/** Google restaurant search for the Where to Watch page. Only visitors past the site password may spend lookups. */
export const findVenues = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ city: z.string().trim().min(2).max(60), query: z.string().trim().max(80).default("") }).parse(d))
  .handler(async ({ data }): Promise<VenueSearchResult> => {
    if (!(await isSiteUnlocked())) return { ok: false, venues: [] };
    try { return { ok: true, venues: await searchVenues(data.city, data.query) }; }
    catch (error) { console.error("Venue search unavailable", error); return { ok: false, venues: [] }; }
  });

/** Lets the AI page know, without a paid search, whether place search is set up. */
export const canFindPlaces = createServerFn({ method: "GET" }).handler(async () => placesReady() && (await isSiteUnlocked()));
/** Food or hotels for FanCircle AI. `near` is the fan's rough area (about a mile), sent only after they agreed to it. */
export const findPlaces = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ kind: z.enum(["food", "stay"]), query: z.string().trim().max(80), city: z.string().trim().min(2).max(60), beside: z.string().trim().max(100), near: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }).nullable() }).parse(d))
  .handler(async ({ data }): Promise<VenueSearchResult> => {
    if (!(await isSiteUnlocked())) return { ok: false, venues: [] };
    try { return { ok: true, venues: await searchPlaces(data) }; }
    catch (error) { console.error("Place search unavailable", error); return { ok: false, venues: [] }; }
  });

export const getVenue = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ id: z.string().regex(/^[A-Za-z0-9_-]{10,200}$/) }).parse(d))
  .handler(async ({ data }): Promise<{ ok: true; venue: VenueDetail } | { ok: false }> => {
    if (!(await isSiteUnlocked())) return { ok: false };
    try { return { ok: true, venue: await venueDetail(data.id) }; }
    catch (error) { console.error("Venue details unavailable", error); return { ok: false }; }
  });
