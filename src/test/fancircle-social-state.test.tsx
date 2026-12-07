import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FanCirclePreviewProvider, useFanCirclePreview } from "@/components/fancircle/PreviewContext";

describe("Independent fan actions", () => {
  it("following the Dallas Cowboys does not join Cowboys Fans in Chicago or grant Players Circle", () => {
    const { result } = renderHook(useFanCirclePreview, { wrapper: FanCirclePreviewProvider });
    act(() => result.current.toggleTeamFollow("team-dallas-cowboys"));
    expect(result.current.followedTeams).toEqual(["team-dallas-cowboys"]);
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
  it("unfollowing a team leaves community membership intact", () => {
    const { result } = renderHook(useFanCirclePreview, { wrapper: FanCirclePreviewProvider });
    act(() => { result.current.toggleTeamFollow("team-dallas-cowboys"); result.current.toggleJoin("preview-cowboys-chicago"); });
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