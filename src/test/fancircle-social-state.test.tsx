import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FanCirclePreviewProvider, useFanCirclePreview } from "@/components/fancircle/PreviewContext";

describe("Independent fan actions", () => {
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
});