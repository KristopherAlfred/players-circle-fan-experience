import { Image } from "expo-image";

import { HOME, img, RESTAURANTS } from "./content";
import { loadScores } from "./scores";

let warmed = false;
/** Fetches what Home shows first while the intro plays, so the screen behind it is already drawn when the intro ends. */
export function warmHome() {
  if (warmed) return;
  warmed = true;
  const photos = [HOME.circles, HOME.tickets, HOME.bars, HOME.watch, HOME.featured.art, HOME.featured.heads, ...RESTAURANTS.slice(0, 3).map((r) => r.image)].map(img).filter((u): u is string => !!u);
  Image.prefetch(photos, "memory-disk").catch(() => {});
  loadScores().catch(() => {});
}
