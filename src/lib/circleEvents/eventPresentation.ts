import travis from "@/assets/events/travis-kelce-football.png.asset.json";

export function eventPriority(title: string) {
  if (/travis\s+kelce/i.test(title)) return 0;
  if (/kyrie\s+irving/i.test(title)) return 1;
  return 2;
}

export function orderedEvents<T extends { title: string }>(events: T[]): T[] {
  return [...events].sort((a, b) => eventPriority(a.title) - eventPriority(b.title));
}

export function eventArtwork(ev: { title: string; hero_image_url: string | null }) {
  return /travis\s+kelce/i.test(ev.title) ? travis.url : ev.hero_image_url;
}