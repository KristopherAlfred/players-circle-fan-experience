import { COMMUNITY_MEDIA as M } from "@/lib/playersTvCommunity";

/** Hosting athletes shown in the AI studio, with the photo used to dress their events. */
export const STUDIO_STARS = [
  { name: "Damian Lillard", sport: "NBA", photo: M.dameStudio },
  { name: "Travis Kelce", sport: "NFL", photo: M.kelcePortrait },
  { name: "Kyrie Irving", sport: "NBA", photo: M.kyrieHoodie },
  { name: "Sloane Stephens", sport: "Tennis", photo: M.sloaneNike },
  { name: "Dr. Myron Rolle", sport: "NFL · Medicine", photo: M.myronScrubs },
  { name: "Dwyane Wade", sport: "NBA", photo: M.wadeSuit },
  { name: "Chris Paul", sport: "NBA", photo: M.chrisPaulOkc },
];

/** Finds an athlete photo from a host name or event title (e.g. "Meet Damian Lillard in Dallas"). */
export function athletePhoto(...texts: (string | null | undefined)[]): string | null {
  const hay = texts.filter(Boolean).join(" ").toLowerCase();
  const hit = STUDIO_STARS.find(s => hay.includes(s.name.toLowerCase()) || hay.includes(s.name.split(" ").pop()!.toLowerCase()));
  return hit?.photo ?? null;
}
