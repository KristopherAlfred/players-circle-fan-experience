import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { isSiteUnlocked } from "@/lib/site-gate.server";
import { searchVenues, venueDetail } from "./venues.server";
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

export const getVenue = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ id: z.string().regex(/^[A-Za-z0-9_-]{10,200}$/) }).parse(d))
  .handler(async ({ data }): Promise<{ ok: true; venue: VenueDetail } | { ok: false }> => {
    if (!(await isSiteUnlocked())) return { ok: false };
    try { return { ok: true, venue: await venueDetail(data.id) }; }
    catch (error) { console.error("Venue details unavailable", error); return { ok: false }; }
  });
