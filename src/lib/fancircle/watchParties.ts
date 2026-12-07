import { PREVIEW_BOOKING } from "./previewFixtures";
import cowboys from "@/assets/fancircle/events/cowboys-watch-party.jpg.asset.json";
import bulls from "@/assets/fancircle/events/bulls-watch-party.jpg.asset.json";
import chiefs from "@/assets/fancircle/events/chiefs-watch-party.jpg.asset.json";
import lakers from "@/assets/fancircle/events/lakers-watch-party.jpg.asset.json";
import cubs from "@/assets/fancircle/events/cubs-watch-party.jpg.asset.json";
import hawks from "@/assets/fancircle/events/hawks-watch-party.jpg.asset.json";
import eagles from "@/assets/fancircle/events/eagles-watch-party.jpg.asset.json";
import steakhouse from "@/assets/fancircle/events/steakhouse-watch-party.jpg.asset.json";
import reaction from "@/assets/fancircle/events/reaction-watch-party.jpg.asset.json";
import rooftop from "@/assets/fancircle/events/rooftop-watch-party.jpg.asset.json";
import landingMotion from "@/assets/fancircle/landing-motion.mp4.asset.json";
import landingPoster from "@/assets/fancircle/landing-motion-poster.jpg.asset.json";
import cowboysLogo from "@/assets/teams/team-dallas-cowboys-logo.png.asset.json";
import bullsLogo from "@/assets/teams/team-chicago-bulls-logo.png.asset.json";
import chiefsLogo from "@/assets/teams/team-kansas-city-chiefs-logo.png.asset.json";
import lakersLogo from "@/assets/teams/team-los-angeles-lakers-logo.png.asset.json";
import cubsLogo from "@/assets/teams/team-chicago-cubs-logo.png.asset.json";
import hawksLogo from "@/assets/teams/team-chicago-blackhawks-logo.png.asset.json";
import eaglesLogo from "@/assets/teams/team-philadelphia-eagles-logo.png.asset.json";

/**
 * Illustrative fan watch-party previews. Only the Cowboys entry uses the canonical
 * booking contract; other team entries support session-only registration previews without bookings.
 * Venue names are sample venues, not partners. Capacity numbers are illustrative.
 */
export type WatchPartyPreview = { id: string; title: string; team: string; city: string; host: string; venue: string; image: string; logo: string; sound: string; reserved: number; rsvps: number; canonical: boolean };
export const WATCH_PARTIES: WatchPartyPreview[] = [
  { id: PREVIEW_BOOKING.eventId, title: "Cowboys Watch Party", team: "Dallas Cowboys", city: "Chicago, IL", host: "Cowboys Fans in Chicago", venue: "Venue pending", image: cowboys.url, logo: cowboysLogo.url, sound: "Game audio on", reserved: 45, rsvps: 32, canonical: true },
  { id: "preview-bulls-loop", title: "Bulls Night in the Loop", team: "Chicago Bulls", city: "Chicago, IL", host: "Bulls Nation Chicago", venue: "Sample venue · The Loop", image: bulls.url, logo: bullsLogo.url, sound: "Game audio on", reserved: 60, rsvps: 41, canonical: false },
  { id: "preview-chiefs-rooftop", title: "Chiefs Kingdom Rooftop", team: "Kansas City Chiefs", city: "Kansas City, MO", host: "Chiefs Kingdom KC", venue: "Sample rooftop venue", image: chiefs.url, logo: chiefsLogo.url, sound: "Outdoor screen", reserved: 80, rsvps: 57, canonical: false },
  { id: "preview-lakers-lounge", title: "Lakers Lounge Night", team: "Los Angeles Lakers", city: "Los Angeles, CA", host: "Lakers Fans LA", venue: "Sample lounge · Downtown", image: lakers.url, logo: lakersLogo.url, sound: "Game audio on", reserved: 40, rsvps: 28, canonical: false },
  { id: "preview-cubs-terrace", title: "Cubs Terrace Day Game", team: "Chicago Cubs", city: "Chicago, IL", host: "Wrigleyville Regulars", venue: "Sample terrace venue", image: cubs.url, logo: cubsLogo.url, sound: "Outdoor TVs", reserved: 70, rsvps: 33, canonical: false },
  { id: "preview-hawks-pub", title: "Blackhawks Pub Night", team: "Chicago Blackhawks", city: "Chicago, IL", host: "Hawks Fans United", venue: "Sample pub", image: hawks.url, logo: hawksLogo.url, sound: "Game audio on", reserved: 35, rsvps: 19, canonical: false },
  { id: "preview-eagles-tavern", title: "Eagles Tavern Takeover", team: "Philadelphia Eagles", city: "Philadelphia, PA", host: "Birds Gang Philly", venue: "Sample tavern", image: eagles.url, logo: eaglesLogo.url, sound: "Game audio on", reserved: 50, rsvps: 44, canonical: false },
];
export const watchPartyById = (id: string) => WATCH_PARTIES.find(party => party.id === id);

/** Sample restaurant ideas — not partners, availability or bookings. */
export const SAMPLE_RESTAURANTS = [
  { name: "Ember & Oak Steakhouse", detail: "Private screening room · Sample", image: steakhouse.url },
  { name: "Skyline Rooftop Kitchen", detail: "Outdoor big screen · Sample", image: rooftop.url },
  { name: "The Corner Tap", detail: "Booths & game audio · Sample", image: reaction.url },
];

/** Sample social posts. Authors and captions are illustrative, not real users. */
export const SAMPLE_FAN_POSTS = [
  { id: "p1", author: "Cowboys Fans in Chicago", place: "Sample sports bar · Chicago", caption: "The whole room when that fourth-quarter touchdown hit 🔥", media: { kind: "video" as const, src: landingMotion.url, poster: landingPoster.url }, partyId: PREVIEW_BOOKING.eventId },
  { id: "p2", author: "Bulls Nation Chicago", place: "Sample venue · The Loop", caption: "Buzzer beater energy. Last week's watch party was unreal.", media: { kind: "image" as const, src: bulls.url }, partyId: "preview-bulls-loop" },
  { id: "p3", author: "The Corner Tap", place: "Sample restaurant", caption: "Fans losing it in booth 4 during overtime 😂", media: { kind: "image" as const, src: reaction.url }, partyId: undefined },
  { id: "p4", author: "Chiefs Kingdom KC", place: "Sample rooftop · Kansas City", caption: "Rooftop sunsets + Chiefs football. Next one is already filling up.", media: { kind: "image" as const, src: chiefs.url }, partyId: "preview-chiefs-rooftop" },
];
