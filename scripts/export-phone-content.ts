// Writes the phone app's content snapshot from the website's own FanCircle modules, so the
// website stays the single source for sample events, teams and photos.
// Run from the project root after changing that content: bun run scripts/export-phone-content.ts
import { writeFileSync } from "node:fs";
import { SAMPLE_RESTAURANTS, WATCH_PARTIES } from "@/lib/fancircle/watchParties";
import { demoOffers, partyOffer, type Offer } from "@/lib/fancircle/offers";
import { DISCOVERY_EVENTS } from "@/lib/fancircle/eventDiscovery";
import { TEAM_PROFILES } from "@/lib/fancircle/teamCatalog";
import { PLAYERS_CIRCLE_ATHLETES, playersCircleEvents, playersCircleKind } from "@/lib/fancircle/playersCircleAthletes";
import { PREVIEW_FAN } from "@/lib/fancircle/previewFixtures";
import ticketPhoto from "@/assets/fancircle/home/chiefs-quarterback-portrait.jpg.asset.json";
import watchPhoto from "@/assets/fancircle/home/cowboys-fans-cheering.jpg.asset.json";
import barPhoto from "@/assets/fancircle/home/sports-bar-screens.jpg.asset.json";
import circlePhoto from "@/assets/fancircle/home/longhorns-student-fans.jpg.asset.json";
import logo from "@/assets/fancircle/fancircle-logo-white.png.asset.json";
import playoffLogo from "@/assets/fancircle/college-football-playoff-logo.jpg.asset.json";
import matchupArt from "@/assets/fancircle/miami-texas-tech-popout.webp.asset.json";
import matchupHeads from "@/assets/fancircle/miami-texas-tech-heads.webp.asset.json";
import miamiMark from "@/assets/teams/team-miami-hurricanes-logo.png.asset.json";
import texasTechMark from "@/assets/teams/team-texas-tech-red-raiders-logo.png.asset.json";
import introVideo from "@/assets/cinematic-intro/fancircle-final-intro.mp4.asset.json";
import { FEATURED_GAME } from "@/lib/fancircle/tickets";

const partyById = new Map(WATCH_PARTIES.map((p) => [p.id, p]));
const events = DISCOVERY_EVENTS.map((e) => {
  const p = partyById.get(e.id) as any;
  return {
    id: e.id, title: e.title, city: e.city, category: e.category, image: e.image, kind: e.kind,
    status: e.status, date: e.date, time: e.time, teams: e.teams, sport: e.sport, isWatchParty: e.isWatchParty,
    venue: p?.venue ?? null, host: p?.host ?? null, logo: p?.logo ?? null,
    sound: p?.sound ?? null, reserved: p?.reserved ?? null, rsvps: p?.rsvps ?? null, location: e.location ?? null,
  };
});
// Demo offers travel without an end date: the phone works it out from today with the website's rule.
const DAY = "2026-01-01";
const bare = ({ expires: _expires, ...offer }: Offer) => offer;
const restaurants = SAMPLE_RESTAURANTS.map((r) => ({ ...r, id: `sample-venue-${r.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` }));
const offers = [
  ...WATCH_PARTIES.flatMap((p) => { const o = partyOffer(p, DAY); return o ? [bare(o)] : []; }),
  ...restaurants.flatMap((r) => demoOffers(r, DAY).map(bare)),
];
const out = {
  events,
  teams: TEAM_PROFILES.map((t: any) => ({ id: t.id, name: t.name, league: t.league, place: t.place, logo: t.logo, cover: t.cover, venue: t.venue ?? null, color: t.color ?? null })),
  athletes: PLAYERS_CIRCLE_ATHLETES.map((a) => ({ id: a.id, name: a.name, sport: a.sport, photo: a.photo, cover: a.cover })),
  playersCircle: playersCircleEvents().map((e: any) => ({
    id: e.id, title: e.title, type: e.event_type, description: e.description, venue: e.venue, city: e.city,
    startsAt: e.starts_at, image: e.hero_image_url, note: e.review_note ?? null, group: playersCircleKind(e),
  })),
  restaurants, offers,
  fan: PREVIEW_FAN,
  home: { tickets: ticketPhoto.url, watch: watchPhoto.url, bars: barPhoto.url, circles: circlePhoto.url, logo: logo.url, intro: introVideo.url,
    // The website's featured matchup card: the same artwork, marks and game.
    featured: { league: FEATURED_GAME.league, eventId: FEATURED_GAME.eventId, art: matchupArt.url, heads: matchupHeads.url, playoff: playoffLogo.url, homeMark: miamiMark.url, awayMark: texasTechMark.url } },
};
writeFileSync("expo/lib/content.gen.json", JSON.stringify(out));
console.log(`events ${out.events.length}, teams ${out.teams.length}, players circle ${out.playersCircle.length}, offers ${out.offers.length}`);
