import type { Post } from "./highlights";

// The videos the full-screen viewer swipes through: the feed as it stood when the fan tapped one. Kept in memory only.
let list: Post[] = [];
let first = 0;

/** Remember the feed's videos and which one was tapped, so the viewer opens on it. */
export function queueReels(posts: Post[], key: string) {
  list = posts.filter((p) => Boolean(p.clip.video));
  first = Math.max(0, list.findIndex((p) => p.key === key));
}
export const queuedReels = () => ({ posts: list, start: first });
