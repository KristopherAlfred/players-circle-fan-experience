import { describe, expect, it } from "vitest";
import { rewardProgress } from "@/lib/fancircle/rewards";

describe("collectible event attendance milestones", () => {
  it("keeps every reward locked with no verified attendance", () => {
    expect(rewardProgress(0).unlocked).toEqual([]);
    expect(rewardProgress(0).next?.events).toBe(1);
  });
  it("unlocks First Check-In at exactly one event", () => {
    expect(rewardProgress(1).unlocked).toEqual(["first-check-in"]);
  });
  it("unlocks Finding Your Crew at exactly three events", () => {
    expect(rewardProgress(3).unlocked).toEqual(["first-check-in", "finding-your-crew"]);
  });
  it("targets Five Games Strong with one remaining after four events", () => {
    const progress = rewardProgress(4);
    expect(progress.next?.id).toBe("five-games-strong");
    expect(progress.remaining).toBe(1);
    expect(progress.percent).toBe(80);
  });
  it("unlocks the animated banner concept at exactly five events", () => {
    expect(rewardProgress(5).unlocked).toContain("five-games-strong");
  });
  it("completes all collectible milestones at ten events", () => {
    const progress = rewardProgress(10);
    expect(progress.unlocked).toHaveLength(4);
    expect(progress.next).toBeNull();
    expect(progress.percent).toBe(100);
  });
});
