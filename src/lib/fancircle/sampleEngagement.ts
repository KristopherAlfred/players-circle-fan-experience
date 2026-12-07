// Sample like, comment and share counts and sample comments for feed posts (owner request). They are illustrative only:
// derived from the post id so they stay the same between visits, never stored, and replaced by real records once accounts are connected.
export type SampleComment = { id: string; name: string; text: string };
export type SampleEngagement = { likes: number; comments: number; shares: number };

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Sample totals for a post: always the same for the same post, with comments and shares a realistic fraction of likes. */
export function sampleEngagement(postId: string): SampleEngagement {
  const h = hash(postId);
  const likes = 1200 + (h % 46800);
  const comments = Math.max(12, Math.round(likes * (0.012 + ((h >>> 8) % 20) / 1000)));
  const shares = Math.max(8, Math.round(likes * (0.02 + ((h >>> 16) % 30) / 1000)));
  return { likes, comments, shares };
}

/** 950 → "950", 1240 → "1.2K", 48300 → "48.3K", 1250000 → "1.3M". */
export function compactCount(n: number): string {
  if (n < 1000) return String(n);
  const [value, unit] = n < 999_950 ? [n / 1000, "K"] : [n / 1_000_000, "M"];
  return `${value.toFixed(1).replace(/\.0$/, "")}${unit}`;
}

const NAMES = ["Marcus T.", "Jasmine R.", "Dre W.", "Sofia L.", "Coach Mike", "Tasha B.", "Eli K.", "Priya N.", "Big Rob", "Hannah S.", "Tre J.", "Camila V."];
const LINES = [
  "That play was unreal 🔥", "Been watching this on repeat all day", "Nobody is stopping them this year", "The crowd went CRAZY",
  "Best game of the season so far", "How did he even pull that off 😮", "We were there, the place was shaking", "Put this in the hall of fame",
  "Refs let them play and it was beautiful", "Watch party next week, who's in?", "I still can't believe that ending", "This is why I love this sport",
  "Rivals in the comments real quiet 👀", "Goosebumps every single time", "Running it back at our watch party", "Somebody check on the other team 😂",
  "Watched this live and screamed so loud my neighbors knocked", "That's a grown man play right there", "Tell me you saw the replay angle 😳", "Sending this to my whole group chat",
  "MVP talk starts now", "The broadcast call made it even better", "Been a fan since day one, this is the year", "Defense had no answer all night",
  "Who else had this game on at the bar?", "Coaching staff deserves a raise", "I need this on a poster", "Unreal energy in that building", "We are so back 🙌", "Instant classic, no debate",
];
/** A few sample comments for a post, the same ones on every visit. */
export function sampleComments(postId: string, count = 18): SampleComment[] {
  const h = hash(postId);
  return Array.from({ length: Math.min(count, LINES.length) }, (_, i) => ({
    id: `sample-${postId}-${i}`,
    name: NAMES[(h + i * 5) % NAMES.length] ?? "Fan",
    text: LINES[(h + i * 7) % LINES.length] ?? "", // 7 shares no factor with the 30 lines, so none repeats
  }));
}
