export type RewardMilestone = {
  id: "first-check-in" | "finding-your-crew" | "five-games-strong" | "fancircle-original";
  events: number;
  title: string;
  reward: string;
  description: string;
};

/** Collectible profile concepts only; no monetary value, perks, prizes or real reward issuance. */
export const REWARD_MILESTONES: RewardMilestone[] = [
  { id: "first-check-in", events: 1, title: "First Check-In", reward: "Starter pin", description: "Your first event memory joins the collection." },
  { id: "finding-your-crew", events: 3, title: "Finding Your Crew", reward: "Community frame", description: "A collectible frame concept for fans who keep showing up." },
  { id: "five-games-strong", events: 5, title: "Five Games Strong", reward: "Animated banner", description: "A motion-banner concept for a growing game-day story." },
  { id: "fancircle-original", events: 10, title: "FanCircle Original", reward: "Hall of Fame badge", description: "A tenth-event collectible milestone concept." },
];

export function rewardProgress(attendanceCount: number) {
  const count = Math.max(0, Math.floor(attendanceCount));
  const unlocked = REWARD_MILESTONES.filter(reward => count >= reward.events).map(reward => reward.id);
  const next = REWARD_MILESTONES.find(reward => count < reward.events) ?? null;
  return {
    count,
    unlocked,
    next,
    percent: next ? Math.min(100, Math.round((count / next.events) * 100)) : 100,
    remaining: next ? next.events - count : 0,
  };
}
