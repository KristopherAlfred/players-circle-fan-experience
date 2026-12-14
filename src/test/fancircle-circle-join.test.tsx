import { useState } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CircleJoinExperience } from "@/components/fancircle/CircleJoinExperience";
import { FanCirclePreviewProvider } from "@/components/fancircle/PreviewContext";
import { joinSwipeCommits, joinSwipeProgress, playJoinStage } from "@/lib/fancircle/circleJoin";

describe("circle join swipe", () => {
  it("follows upward travel only", () => {
    expect(joinSwipeProgress(400, 420)).toBe(0);
    expect(joinSwipeProgress(400, 270)).toBe(.5);
    expect(joinSwipeProgress(400, 80)).toBe(1);
  });
  it("commits for a deliberate swipe or a short fast flick, not a tap or downward travel", () => {
    expect(joinSwipeCommits(64, 0)).toBe(true);
    expect(joinSwipeCommits(30, .5)).toBe(true);
    expect(joinSwipeCommits(30, .2)).toBe(false);
    expect(joinSwipeCommits(-80, 0)).toBe(false);
  });
});

const ID = "preview-cowboys-chicago";
function Page({ onJoin }: { onJoin: () => void }) {
  const [joined, setJoined] = useState(false);
  return <FanCirclePreviewProvider><CircleJoinExperience id={ID} joined={joined} onJoin={() => { onJoin(); setJoined(true); }} /></FanCirclePreviewProvider>;
}

describe("circle join on the profile", () => {
  afterEach(() => vi.useRealTimers());
  it("shows the dome without joining, joins once on the swipe action, then gets out of the way", () => {
    vi.useFakeTimers();
    const onJoin = vi.fn();
    render(<Page onJoin={onJoin} />);
    const swipe = screen.getByRole("button", { name: "Swipe up to join Cowboys Fans in Chicago" });
    expect(onJoin).not.toHaveBeenCalled();
    fireEvent.click(swipe);
    expect(onJoin).toHaveBeenCalledTimes(1);
    expect(screen.getByText("You’re in the Circle.")).toBeInTheDocument();
    expect(screen.getByText("Cowboys Fans in Chicago")).toBeInTheDocument();
    fireEvent.click(swipe);
    expect(onJoin).toHaveBeenCalledTimes(1);
    act(() => { vi.advanceTimersByTime(5000); });
    expect(screen.queryByRole("region", { name: "Join Cowboys Fans in Chicago" })).toBeNull();
  });
  it("lets a Join button on the same page play the swipe, and only for that circle", () => {
    const onJoin = vi.fn();
    render(<Page onJoin={onJoin} />);
    expect(playJoinStage("some-other-circle")).toBe(false);
    expect(onJoin).not.toHaveBeenCalled();
    act(() => { expect(playJoinStage(ID)).toBe(true); });
    expect(onJoin).toHaveBeenCalledTimes(1);
  });
});
