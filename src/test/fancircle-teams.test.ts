import { describe, expect, it } from "vitest";
import { TEAM_PROFILES, communityTeamsForLeague, teamById } from "@/lib/fancircle/teamCatalog";
import { communitiesForTeam, postsForTeams, eventsForTeams } from "@/lib/fancircle/teamContent";

describe("Team presentation associations", () => {
  it("supports every current league without using source sample follower totals", () => {
    expect(new Set(TEAM_PROFILES.map(team => team.league))).toEqual(new Set(["NFL", "NBA", "WNBA", "MLB", "NHL", "College", "MLS"]));
    expect(TEAM_PROFILES).toHaveLength(236);
    expect(TEAM_PROFILES.every(team => !("members" in team) && !("followers" in team))).toBe(true);
    expect(teamById("team-dallas-cowboys")?.venue).toBe("AT&T Stadium");
    expect(teamById("team-dallas-cowboys")?.verified).toBe(true);
    expect(teamById("team-baylor-bears")).toMatchObject({ name: "Baylor Bears", league: "College", place: "Waco, TX", verified: true });
  });
  it("surfaces college teams within the initial mixed community results", () => {
    const initialTeams = communityTeamsForLeague().slice(0, 18);
    expect(initialTeams.some(team => team.id === "team-baylor-bears")).toBe(true);
    expect(initialTeams.filter(team => team.league === "College").length).toBeGreaterThanOrEqual(7);
    expect(communityTeamsForLeague("College").every(team => team.league === "College")).toBe(true);
  });
  it("personalizes team content only for explicitly followed teams", () => {
    expect(postsForTeams([])).toEqual([]);
    expect(postsForTeams(["team-dallas-cowboys"]).map(post => post.id)).toEqual(["preview-post-1"]);
    expect(postsForTeams(["team-chicago-bulls"]).map(post => post.id)).toEqual(["preview-post-2"]);
    expect(eventsForTeams(["team-dallas-cowboys"]).map(event => event.id)).toEqual(["preview-cowboys-watch-party"]);
  });
  it("supports multiple independent communities for the Dallas Cowboys", () => {
    const created = [{ id: "preview-cowboys-dallas", name: "Cowboys Fans in Dallas", description: "Preview", image: "", category: "Teams", teamIds: ["team-dallas-cowboys"] }];
    expect(communitiesForTeam("team-dallas-cowboys", created).map(circle => circle.id)).toEqual(["preview-cowboys-chicago", "preview-cowboys-dallas"]);
    expect(communitiesForTeam("team-chicago-bulls", created).map(circle => circle.id)).toEqual(["preview-chicago-hoops"]);
  });
  it("keeps relevant exclusive events premium and on their canonical IDs", () => {
    const chiefs = eventsForTeams(["team-kansas-city-chiefs"]);
    expect(chiefs.map(event => event.id)).toEqual(["travis-kelce-meet-and-greet"]);
    expect(chiefs[0]?.kind).toBe("premium");
    expect(eventsForTeams(["team-dallas-mavericks"]).map(event => event.id)).toEqual(["kyrie-irving-shoe-giveaway"]);
    expect(eventsForTeams(["team-new-york-liberty"])).toEqual([]);
  });
});