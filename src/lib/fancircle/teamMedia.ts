import { teamById, type TeamProfile } from "./teamCatalog";
import { FAN_REACTION_LABEL } from "./feedMoments";
import { WATCH_PARTIES, watchPartyById, type WatchPartyPreview } from "./watchParties";
import { watchPartyDiscoveryEvent } from "./eventDiscovery";
import baylorCover from "@/assets/fancircle/teams/baylor-cover.jpg.asset.json";
import baylorWatch from "@/assets/fancircle/teams/baylor-watch.jpg.asset.json";
import baylorTailgate from "@/assets/fancircle/teams/baylor-tailgate.jpg.asset.json";
import collegeFb from "@/assets/fancircle/teams/college-fb.jpg.asset.json";
import collegeBb from "@/assets/fancircle/teams/college-bb.jpg.asset.json";
import wnba from "@/assets/fancircle/teams/wnba.jpg.asset.json";
import mls from "@/assets/fancircle/teams/mls.jpg.asset.json";
import soccerPub from "@/assets/fancircle/teams/soccer-pub.jpg.asset.json";
import proStadium from "@/assets/fancircle/teams/pro-stadium.jpg.asset.json";
import reaction from "@/assets/fancircle/events/reaction-watch-party.jpg.asset.json";
import landingMotion from "@/assets/fancircle/landing-motion.mp4.asset.json";
import landingPoster from "@/assets/fancircle/landing-motion-poster.jpg.asset.json";

/** Team-tailored illustrative media. Generated photos, never official team content. */
const TAILORED: Record<string, { cover: string; party: string; extra: string }> = {
  "team-baylor-bears": { cover: baylorCover.url, party: baylorWatch.url, extra: baylorTailgate.url },
};
const LEAGUE_MEDIA: Record<string, { cover: string; party: string }> = {
  College: { cover: collegeFb.url, party: collegeBb.url },
  WNBA: { cover: wnba.url, party: wnba.url },
  MLS: { cover: mls.url, party: soccerPub.url },
};
export function teamCover(team: TeamProfile) { return TAILORED[team.id]?.cover || team.cover || LEAGUE_MEDIA[team.league]?.cover || proStadium.url; }
export function teamHasTailoredCover(team: TeamProfile) { return !!TAILORED[team.id] || !!team.cover; }

export type SocialPostPreview = { id: string; author: string; place: string; caption: string; media: { kind: "image"; src: string } | { kind: "video"; src: string; poster: string }; partyId?: string; teamId?: string; tag?: string };

/** One sample fan-hosted watch party per team; display-only, never bookable. */
export function teamWatchParty(team: TeamProfile): WatchPartyPreview {
  const existing = WATCH_PARTIES.find(party => party.team === team.name);
  if (existing) return existing;
  const city = team.place.split(",")[0] ?? team.place;
  return { id: `team-party-${team.id}`, title: `${team.name} Watch Party`, team: team.name, city: team.place, host: `${team.name} Fans in ${city}`, venue: "Sample venue", image: TAILORED[team.id]?.party || LEAGUE_MEDIA[team.league]?.party || teamCover(team), logo: team.logo, sound: "Game audio on", reserved: 40, rsvps: 24, canonical: false };
}
export function teamDiscoveryEvent(team: TeamProfile) { return watchPartyDiscoveryEvent(teamWatchParty(team)); }
export function anyWatchPartyById(id: string) {
  const direct = watchPartyById(id); if (direct) return direct;
  if (!id.startsWith("team-party-")) return undefined;
  const team = teamById(id.slice("team-party-".length));
  return team ? teamWatchParty(team) : undefined;
}
export function teamPosts(team: TeamProfile): SocialPostPreview[] {
  const party = teamWatchParty(team); const short = team.name.split(" ").slice(-1)[0];
  const host = party.host;
  return [
    { id: `${team.id}-p1`, teamId: team.id, author: host, place: `Last watch party · ${team.place}`, caption: `Throwback to our last ${short} watch party. The place was shaking 🔥`, media: { kind: "image", src: party.image }, partyId: party.id },
    { id: `${team.id}-p2`, teamId: team.id, author: `${short} Fan Club`, place: `Fan reactions · ${team.place}`, caption: `Fans reacting to that final play. Who was there?`, media: { kind: "video", src: landingMotion.url, poster: landingPoster.url }, tag: FAN_REACTION_LABEL },
    { id: `${team.id}-p3`, teamId: team.id, author: `${team.name} Fans`, place: team.venue || team.place, caption: TAILORED[team.id] ? `Tailgate season with the ${short} family 💚💛` : `Game day energy. Nothing like it.`, media: { kind: "image", src: TAILORED[team.id]?.extra || teamCover(team) } },
  ];
}
export function postsForTeamIds(ids: string[]) { return ids.flatMap(id => { const t = teamById(id); return t ? teamPosts(t) : []; }); }
export const reactionPhoto = reaction.url;

/** Secondary team accents for themed profiles; default is a light tint of the primary. */
const TEAM_ACCENTS: Record<string, string> = {
  "team-baylor-bears": "#ffb81c", "team-dallas-cowboys": "#869397", "team-los-angeles-lakers": "#fdb927", "team-kansas-city-chiefs": "#ffb612",
  "team-chicago-bears": "#c83803", "team-philadelphia-eagles": "#a5acaf", "team-golden-state-warriors": "#1d428a", "team-chicago-cubs": "#cc3433",
  "team-texas-longhorns": "#ffffff", "team-notre-dame-fighting-irish": "#c99700", "team-green-bay-packers": "#ffb612", "team-pittsburgh-steelers": "#ffb612",
};
export function teamTheme(team: TeamProfile) {
  const primary = `#${team.color || "c8102e"}`;
  return { "--team": primary, "--team-accent": TEAM_ACCENTS[team.id] ?? `color-mix(in oklab, ${primary} 45%, white)` } as React.CSSProperties;
}
