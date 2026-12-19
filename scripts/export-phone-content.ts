// Writes the phone app's content snapshot from the website's own FanCircle modules, so the
// website stays the single source for sample events, teams and photos.
// Run from the project root after changing that content: bun run scripts/export-phone-content.ts
import { writeFileSync } from "node:fs";
import { WATCH_PARTIES } from "@/lib/fancircle/watchParties";
import { DISCOVERY_EVENTS } from "@/lib/fancircle/eventDiscovery";
import { TEAM_PROFILES } from "@/lib/fancircle/teamCatalog";
import { PLAYERS_CIRCLE_ATHLETES, playersCircleEvents } from "@/lib/fancircle/playersCircleAthletes";
import { PREVIEW_FAN } from "@/lib/fancircle/previewFixtures";
import ticketPhoto from "@/assets/fancircle/home/chiefs-quarterback-portrait.jpg.asset.json";
import watchPhoto from "@/assets/fancircle/home/cowboys-fans-cheering.jpg.asset.json";
import barPhoto from "@/assets/fancircle/home/sports-bar-screens.jpg.asset.json";
import circlePhoto from "@/assets/fancircle/home/longhorns-student-fans.jpg.asset.json";
import logo from "@/assets/fancircle/fancircle-logo-white.png.asset.json";

const partyById = new Map(WATCH_PARTIES.map((p) => [p.id, p]));
const events = DISCOVERY_EVENTS.map((e) => {
  const p = partyById.get(e.id) as any;
  return {
    id: e.id, title: e.title, city: e.city, category: e.category, image: e.image, kind: e.kind,
    status: e.status, date: e.date, time: e.time, teams: e.teams, sport: e.sport, isWatchParty: e.isWatchParty,
    venue: p?.venue ?? null, host: p?.host ?? null, logo: p?.logo ?? null,
    sound: p?.sound ?? null, reserved: p?.reserved ?? null, rsvps: p?.rsvps ?? null,
  };
});
const out = {
  events,
  teams: TEAM_PROFILES.map((t: any) => ({ id: t.id, name: t.name, league: t.league, place: t.place, logo: t.logo, cover: t.cover, venue: t.venue ?? null, color: t.color ?? null })),
  athletes: PLAYERS_CIRCLE_ATHLETES.map((a) => ({ id: a.id, name: a.name, sport: a.sport, photo: a.photo, cover: a.cover })),
  playersCircle: playersCircleEvents().map((e: any) => ({
    id: e.id, title: e.title, type: e.event_type, description: e.description, venue: e.venue, city: e.city,
    startsAt: e.starts_at, image: e.hero_image_url, note: e.review_note ?? null,
  })),
  fan: PREVIEW_FAN,
  home: { tickets: ticketPhoto.url, watch: watchPhoto.url, bars: barPhoto.url, circles: circlePhoto.url, logo: logo.url },
};
writeFileSync("expo/lib/content.gen.json", JSON.stringify(out));
console.log(`events ${out.events.length}, teams ${out.teams.length}, players circle ${out.playersCircle.length}`);
