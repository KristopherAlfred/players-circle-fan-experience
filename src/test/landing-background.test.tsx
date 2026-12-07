import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LandingVideoBackground } from "@/components/fancircle/LandingVideoBackground";

afterEach(() => { cleanup(); vi.restoreAllMocks(); });
describe("Muted landing background", () => {
  it("starts silent and prevents accidental sound changes", () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    const { container } = render(<LandingVideoBackground />);
    const video = container.querySelector("video");
    if (!video) throw new Error("Missing background player");
    expect(play).toHaveBeenCalled();
    expect(video.muted).toBe(true);
    video.muted = false;
    fireEvent.volumeChange(video);
    expect(video.muted).toBe(true);
  });
  it("pauses on leaving the landing so background playback cannot overlap the intro", () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    const { unmount } = render(<LandingVideoBackground />);
    unmount();
    expect(pause).toHaveBeenCalledTimes(1);
  });
});