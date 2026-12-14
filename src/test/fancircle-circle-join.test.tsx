import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { JoinButton } from "@/components/fancircle/SocialControls";
import { FanCirclePreviewProvider } from "@/components/fancircle/PreviewContext";
import { joinSwipeCommits, joinSwipeProgress } from "@/lib/fancircle/circleJoin";

describe("circle join swipe", () => {
  it("follows upward travel only", () => {
    expect(joinSwipeProgress(400, 420)).toBe(0);
    expect(joinSwipeProgress(400, 310)).toBe(.5);
    expect(joinSwipeProgress(400, 100)).toBe(1);
  });
  it("opens for a deliberate swipe or a short fast flick, not a tap", () => {
    expect(joinSwipeCommits(64, 0)).toBe(true);
    expect(joinSwipeCommits(30, .5)).toBe(true);
    expect(joinSwipeCommits(30, .2)).toBe(false);
    expect(joinSwipeCommits(-80, 0)).toBe(false);
  });
});

describe("circle join confirmation", () => {
  it("does not join on opening or swiping; only the final button joins", () => {
    render(<FanCirclePreviewProvider><JoinButton id="preview-cowboys-chicago" /></FanCirclePreviewProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Join circle" }));
    const dialog = screen.getByRole("dialog", { name: "Join Cowboys Fans in Chicago" });
    expect(screen.getByRole("button", { name: "Join circle" })).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(within(dialog).getByRole("button", { name: "Swipe up to continue" }));
    expect(within(dialog).getByRole("button", { name: "Join Cowboys Fans in Chicago" })).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("button", { name: "Join circle" })).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(within(dialog).getByRole("button", { name: "Join Cowboys Fans in Chicago" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Joined" })).toHaveAttribute("aria-pressed", "true");
  });
  it("can be dismissed without joining", () => {
    render(<FanCirclePreviewProvider><JoinButton id="preview-cowboys-chicago" /></FanCirclePreviewProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Join circle" }));
    fireEvent.click(screen.getByRole("button", { name: "Close join circle" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Join circle" })).toHaveAttribute("aria-pressed", "false");
  });
});
