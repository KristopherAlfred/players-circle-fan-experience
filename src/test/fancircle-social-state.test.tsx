import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { FanCirclePreviewProvider, useFanCirclePreview } from "@/components/fancircle/PreviewContext";

describe("Fan actions and canonical team circles", () => {
  beforeEach(() => window.localStorage.clear());
  // Verified-fans-only preview: a fan confirms one circle, then every other circle is locked.
  it("asks a fan to confirm before joining, then joins only that team's circle without granting Players Circle", () => {
    const { result } = renderHook(useFanCirclePreview, { wrapper: FanCirclePreviewProvider });
    act(() => result.current.toggleTeamFollow("team-baylor-bears"));
    expect(result.current.verifying).toBe("team-baylor-bears");
    expect(result.current.joined).toEqual([]);
    act(() => result.current.confirmVerify());
    expect(result.current.home).toBe("team-baylor-bears");
    expect(result.current.followedTeams).toEqual(["team-baylor-bears"]);
    expect(result.current.joined).toEqual(["fan-circle-team-baylor-bears"]);
    expect(result.current.membership).toBe("visitor");
  });
  it("stops a verified Baylor fan from joining another team or group", () => {
    const { result } = renderHook(useFanCirclePreview, { wrapper: FanCirclePreviewProvider });
    act(() => result.current.toggleTeamFollow("team-baylor-bears"));
    act(() => result.current.confirmVerify());
    act(() => { result.current.toggleTeamFollow("team-dallas-cowboys"); result.current.toggleJoin("fan-circle-team-georgia-bulldogs"); result.current.toggleJoin("preview-cowboys-chicago"); });
    expect(result.current.verifying).toBeNull();
    expect(result.current.followedTeams).toEqual(["team-baylor-bears"]);
    expect(result.current.joined).toEqual(["fan-circle-team-baylor-bears"]);
    expect(result.current.notice).toMatch(/one circle/);
  });
  it("lets a verified fan join and leave their own team's other communities", () => {
    const { result } = renderHook(useFanCirclePreview, { wrapper: FanCirclePreviewProvider });
    act(() => result.current.toggleTeamFollow("team-baylor-bears"));
    act(() => result.current.confirmVerify());
    act(() => result.current.toggleJoin("baylor"));
    expect(result.current.joined).toEqual(["fan-circle-team-baylor-bears", "baylor"]);
    act(() => result.current.toggleJoin("baylor"));
    expect(result.current.joined).toEqual(["fan-circle-team-baylor-bears"]);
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
});
