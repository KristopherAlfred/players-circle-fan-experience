import { PREVIEW_CIRCLES, PREVIEW_POSTS } from "./previewFixtures";
import { DISCOVERY_EVENTS, EVENT_TEAM_IDS } from "./eventDiscovery";
import { COMMUNITY_GROUPS } from "@/lib/playersTvCommunity";
import { TEAM_PROFILES, teamById, type TeamProfile } from "./teamCatalog";
import { teamCover } from "./teamMedia";

export { EVENT_TEAM_IDS };

export type TeamCommunity = typeof PREVIEW_CIRCLES[number] & { teamIds?: string[] };
/** Explicit presentation associations, not official affiliations, roster or live event claims. */
export const COMMUNITY_TEAM_IDS: Record<string, string[]> = {
  "preview-cowboys-chicago": ["team-dallas-cowboys"],
  "preview-chicago-hoops": ["team-chicago-bulls"],
  baylor: ["team-baylor-bears"],
};

/** One clearly labelled fan-organized preview circle per supported team. */
export function teamFanCircle(team: TeamProfile): TeamCommunity {
  return {
    id: `fan-circle-${team.id}`,
    name: `${team.name} Fan Circle`,
    category: `${team.league} · Fan community`,
    description: `A free fan-organized space for ${team.name} conversations, watch parties and game-day reactions. Sample preview, not an official team account.`,
    image: teamCover(team),
    teamIds: [team.id],
  };
}

export function sourceGroupCircles(): TeamCommunity[] {
  return COMMUNITY_GROUPS.map(group => ({
    id: group.id,
    name: group.name,
    category: "Players Circle community · Free",
    description: group.blurb,
    image: group.image,
    ...(COMMUNITY_TEAM_IDS[group.id] ? { teamIds: COMMUNITY_TEAM_IDS[group.id] } : {}),
  }));
}

export function allPreviewCircles(created: TeamCommunity[] = []): TeamCommunity[] {
  return [...PREVIEW_CIRCLES, ...sourceGroupCircles(), ...TEAM_PROFILES.map(teamFanCircle), ...created];
}

export function previewCircleById(id: string, created: TeamCommunity[] = []) {
  return allPreviewCircles(created).find(circle => circle.id === id);
}

export function communitiesForTeam(id: string, created: TeamCommunity[] = []) {
  const team = teamById(id);
  const circles: TeamCommunity[] = [...PREVIEW_CIRCLES, ...created];
  const associated = circles.filter(circle => (circle.teamIds ?? COMMUNITY_TEAM_IDS[circle.id] ?? []).includes(id));
  if (team && !associated.some(circle => circle.id === `fan-circle-${id}`)) associated.push(teamFanCircle(team));
  return associated;
}

export function postsForTeams(ids: string[]) {
  return PREVIEW_POSTS.filter(post => (COMMUNITY_TEAM_IDS[post.circleId] ?? []).some(id => ids.includes(id)));
}

export function eventsForTeams(ids: string[]) {
  return DISCOVERY_EVENTS.filter(event => (EVENT_TEAM_IDS[event.id] ?? []).some(id => ids.includes(id)));
}
