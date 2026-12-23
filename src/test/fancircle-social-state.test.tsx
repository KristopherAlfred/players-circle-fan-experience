import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, beforeEach } from "vitest";
import { FanCirclePreviewProvider, useFanCirclePreview } from "@/components/fancircle/PreviewContext";

// Teams and circles are kept between visits, so each test starts on a clean device.
beforeEach(() => localStorage.clear());
describe("Fan actions and canonical team circles", () => {
  it.each([
    { teamId: "team-dallas-cowboys", circleId: "fan-circle-team-dallas-cowboys" },
    { teamId: "team-georgia-bulldogs", circleId: "fan-circle-team-georgia-bulldogs" },
  ])("following $teamId automatically joins its main circle without granting Players Circle", ({ teamId, circleId }) => {
    const { result } = renderHook(useFanCirclePreview, { wrapper: FanCirclePreviewProvider });
    act(() => result.current.toggleTeamFollow(teamId));
    expect(result.current.followedTeams).toEqual([teamId]);
    expect(result.current.joined).toEqual([circleId]);
    expect(result.current.joined).not.toContain("preview-cowboys-chicago");
    expect(result.current.followed).toEqual([]);
    expect(result.current.membership).toBe("visitor");
  });
  it("joining Cowboys Fans in Chicago never automatically follows the Cowboys", () => {
    const { result } = renderHook(useFanCirclePreview, { wrapper: FanCirclePreviewProvider });
    act(() => result.current.toggleJoin("preview-cowboys-chicago"));
    expect(result.current.joined).toEqual(["preview-cowboys-chicago"]);
    expect(result.current.followedTeams).toEqual([]);
  });
  it("unfollowing leaves the main circle but keeps other community memberships", () => {
    const { result } = renderHook(useFanCirclePreview, { wrapper: FanCirclePreviewProvider });
    act(() => { result.current.toggleTeamFollow("team-dallas-cowboys"); result.current.toggleJoin("preview-cowboys-chicago"); });
    expect(result.current.joined).toEqual(["fan-circle-team-dallas-cowboys", "preview-cowboys-chicago"]);
    act(() => result.current.toggleTeamFollow("team-dallas-cowboys"));
    expect(result.current.followedTeams).toEqual([]);
    expect(result.current.joined).toEqual(["preview-cowboys-chicago"]);
  });
  it("keeps a newly created community in the preview without granting Host or Players Circle membership", () => {
    const { result } = renderHook(useFanCirclePreview, { wrapper: FanCirclePreviewProvider });
    act(() => result.current.setCreatedCircles([{ id: "preview-created-1", name: "Chicago Game Day", category: "Teams", description: "Session preview", image: "" }]));
    expect(result.current.createdCircles.map(circle => circle.name)).toEqual(["Chicago Game Day"]);
    expect(result.current.membership).toBe("visitor");
    expect(result.current.booking.status).toBe("draft");
  });
  it("following a fan does not join a circle, RSVP or grant membership", () => {
    const { result } = renderHook(useFanCirclePreview, { wrapper: FanCirclePreviewProvider });
    act(() => result.current.toggleFollow("preview-maya"));
    expect(result.current.followed).toEqual(["preview-maya"]);
    expect(result.current.joined).toEqual([]);
    expect(result.current.membership).toBe("visitor");
    expect(result.current.booking.status).toBe("draft");
  });
  it("joining a circle does not follow a fan, RSVP or grant premium membership", () => {
    const { result } = renderHook(useFanCirclePreview, { wrapper: FanCirclePreviewProvider });
    act(() => result.current.toggleJoin("preview-cowboys-chicago"));
    expect(result.current.joined).toEqual(["preview-cowboys-chicago"]);
    expect(result.current.followed).toEqual([]);
    expect(result.current.membership).toBe("visitor");
    expect(result.current.booking.status).toBe("draft");
  });
  it("keeps an RSVP in My Events across navigation without granting membership", () => {
    const { result } = renderHook(useFanCirclePreview, { wrapper: FanCirclePreviewProvider });
    act(() => result.current.setEventRsvp("preview-cowboys-watch-party", "going"));
    expect(result.current.eventRsvps["preview-cowboys-watch-party"]).toBe("going");
    expect(result.current.membership).toBe("visitor");
    act(() => result.current.setEventRsvp("preview-cowboys-watch-party", "waitlist"));
    expect(result.current.eventRsvps["preview-cowboys-watch-party"]).toBe("waitlist");
  });
  it("removes a cancelled preview plan from My Events", () => {
    const { result } = renderHook(useFanCirclePreview, { wrapper: FanCirclePreviewProvider });
    act(() => result.current.setEventRsvp("preview-cowboys-watch-party", "going"));
    act(() => result.current.setEventRsvp("preview-cowboys-watch-party", "none"));
    expect(result.current.eventRsvps).toEqual({});
  });
  it("uses the same joined state when joining and leaving any circle", () => {
    const { result } = renderHook(useFanCirclePreview, { wrapper: FanCirclePreviewProvider });
    act(() => result.current.toggleJoin("fan-circle-team-new-orleans-pelicans"));
    expect(result.current.joined).toEqual(["fan-circle-team-new-orleans-pelicans"]);
    act(() => result.current.toggleJoin("fan-circle-team-new-orleans-pelicans"));
    expect(result.current.joined).toEqual([]);
  });
});