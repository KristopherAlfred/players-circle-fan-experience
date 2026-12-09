import { PREVIEW_FAN, PREVIEW_PROFILE_MOMENTS } from "./previewFixtures";
import { TEAM_PROFILES } from "./teamCatalog";
import { teamCover, teamWatchParty } from "./teamMedia";

/** A fan the username search can find. Sample people only until company accounts are connected. */
export type DirectoryFan = { id: string; name: string; handle: string; bio: string; city: string; teams: string[]; avatar?: string };

/** Sample fans for the design preview; never real accounts, and never counted as followers. */
export const SAMPLE_FANS: DirectoryFan[] = [
  { id: PREVIEW_FAN.id, name: PREVIEW_FAN.name, handle: PREVIEW_FAN.handle, bio: PREVIEW_FAN.bio, city: PREVIEW_FAN.city, teams: PREVIEW_FAN.teams, avatar: PREVIEW_FAN.avatar },
  { id: "preview-jordan", name: "Jordan Davis", handle: "jordancourtside", bio: "Courtside dreamer. Here for the fourth quarter.", city: "Chicago, IL", teams: ["Chicago Bulls", "Chicago Bears"] },
  { id: "preview-fan-tasha", name: "Tasha Reed", handle: "tasha_dawgs", bio: "Saturdays are for the Dawgs.", city: "Atlanta, GA", teams: ["Georgia Bulldogs", "Atlanta Hawks"] },
  { id: "preview-fan-marcus", name: "Marcus Lee", handle: "marcus.hoops", bio: "Pickup games and playoff runs.", city: "Los Angeles, CA", teams: ["Los Angeles Lakers"] },
  { id: "preview-fan-dani", name: "Dani Alvarez", handle: "dani_kc", bio: "Tailgate first, kickoff second.", city: "Kansas City, MO", teams: ["Kansas City Chiefs"] },
  { id: "preview-fan-chris", name: "Chris Walker", handle: "sicem_chris", bio: "Baylor alum. Watch-party regular.", city: "Waco, TX", teams: ["Baylor Bears", "Dallas Cowboys"] },
  { id: "preview-fan-priya", name: "Priya Patel", handle: "priyainthebronx", bio: "Baseball summers, forever.", city: "New York, NY", teams: ["New York Yankees"] },
  { id: "preview-fan-andre", name: "Andre Thompson", handle: "dre_buckeye", bio: "O-H! Game day is a family thing.", city: "Columbus, OH", teams: ["Ohio State Buckeyes"] },
  { id: "preview-fan-kayla", name: "Kayla Brooks", handle: "kayla.aces", bio: "Women's hoops, every night.", city: "Las Vegas, NV", teams: ["Las Vegas Aces", "Golden State Warriors"] },
  { id: "preview-fan-leo", name: "Leo Martinez", handle: "leo_fc", bio: "Matchday scarves and late kickoffs.", city: "Miami, FL", teams: ["Inter Miami CF"] },
  { id: "preview-fan-sam", name: "Sam Carter", handle: "samflieseagles", bio: "Go Birds. That's the bio.", city: "Philadelphia, PA", teams: ["Philadelphia Eagles"] },
  { id: "preview-fan-jules", name: "Jules Bennett", handle: "jules_hornsup", bio: "Hook 'em. Burnt orange everything.", city: "Austin, TX", teams: ["Texas Longhorns"] },
];

const clean = (value: string) => value.trim().replace(/^@+/, "").toLowerCase();

export function fanByHandle(handle: string): DirectoryFan | undefined {
  const wanted = clean(handle);
  return SAMPLE_FANS.find(fan => fan.handle === wanted);
}

/**
 * Finds fans by username. "@name" searches usernames only; plain text also matches display names.
 * Usernames that start with the search come first. `exclude` hides the fan who is searching.
 */
export function searchFans(query: string, exclude = ""): DirectoryFan[] {
  const q = clean(query);
  const self = clean(exclude);
  const others = SAMPLE_FANS.filter(fan => fan.handle !== self);
  if (!q) return others;
  const usernameOnly = query.trim().startsWith("@");
  return others
    .filter(fan => fan.handle.includes(q) || (!usernameOnly && fan.name.toLowerCase().includes(q)))
    .sort((a, b) => Number(b.handle.startsWith(q)) - Number(a.handle.startsWith(q)));
}

export function fanInitials(name: string) {
  return name.split(/\s+/).map(part => part.charAt(0)).join("").slice(0, 2).toUpperCase();
}

/** A photo tile on a fan profile. */
export type FanMoment = { id: string; image: string; text: string };

/** Sample photo grid for a fan: pictures tailored to their favorite teams, then shared game-day photos up to nine. Never real uploads. */
export function fanMoments(fan: DirectoryFan): FanMoment[] {
  const mine = fan.teams.flatMap(name => {
    const team = TEAM_PROFILES.find(t => t.name === name);
    if (!team) return [];
    const short = team.name.split(" ").slice(-1)[0] ?? team.name;
    const party = teamWatchParty(team);
    return [
      { image: teamCover(team), text: `Game day at ${team.venue || team.place}.` },
      { image: party.image, text: `${short} watch party night.` },
    ];
  });
  const start = fan.handle.length % PREVIEW_PROFILE_MOMENTS.length;
  const shared = PREVIEW_PROFILE_MOMENTS.map((_, i) => PREVIEW_PROFILE_MOMENTS[(start + i) % PREVIEW_PROFILE_MOMENTS.length]).filter(m => m !== undefined).map(m => ({ image: m.image, text: m.text.replace(" Sample collection photo.", "") }));
  const seen = new Set<string>();
  return [...mine, ...shared].filter(m => !seen.has(m.image) && seen.add(m.image)).slice(0, 9).map((m, i) => ({ ...m, id: `${fan.handle}-moment-${i}` }));
}
