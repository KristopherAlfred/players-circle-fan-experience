import { PREVIEW_CIRCLES, PREVIEW_POSTS } from "./previewFixtures";
import { DISCOVERY_EVENTS } from "./eventDiscovery";

export type TeamCommunity = typeof PREVIEW_CIRCLES[number] & { teamIds?: string[] };
/** Explicit presentation associations, not official affiliations, roster or live event claims. */
export const COMMUNITY_TEAM_IDS: Record<string, string[]> = {
  "preview-cowboys-chicago": ["team-dallas-cowboys"],
  "preview-chicago-hoops": ["team-chicago-bulls"],
};
export const EVENT_TEAM_IDS: Record<string, string[]> = {
  "preview-cowboys-watch-party": ["team-dallas-cowboys"],
  "travis-kelce-meet-and-greet": ["team-kansas-city-chiefs"],
  "kyrie-irving-shoe-giveaway": ["team-dallas-mavericks"],
  "damian-lillard-three-point-contest": ["team-portland-trail-blazers"],
  "damian-lillard-dallas-meet-and-greet": ["team-portland-trail-blazers"],
};
export function communitiesForTeam(id: string, created: TeamCommunity[] = []) {
  const circles: TeamCommunity[] = [...PREVIEW_CIRCLES, ...created];
  return circles.filter(circle => (circle.teamIds ?? COMMUNITY_TEAM_IDS[circle.id] ?? []).includes(id));
}
export function postsForTeams(ids: string[]) {
  return PREVIEW_POSTS.filter(post => (COMMUNITY_TEAM_IDS[post.circleId] ?? []).some(id => ids.includes(id)));
}
export function eventsForTeams(ids: string[]) {
  return DISCOVERY_EVENTS.filter(event => (EVENT_TEAM_IDS[event.id] ?? []).some(id => ids.includes(id)));
}