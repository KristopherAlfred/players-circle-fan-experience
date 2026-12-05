/** Sample daily PlayersTV lineup: rotates the shows list by calendar day into 3-hour blocks.
 *  It is a generated guide, not the official broadcast schedule. */
export type GuideShow = { id: string; title: string; description: string; category: string; image: string };
export type GuideSlot = { show: GuideShow; startHour: number; endHour: number };
export const GUIDE_BLOCK_HOURS = 3;

export function dayNumber(d: Date) { return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); }

export function dailyLineup(shows: GuideShow[], date: Date): GuideSlot[] {
  if (!shows.length) return [];
  const offset = (dayNumber(date) * 5) % shows.length;
  return Array.from({ length: 24 / GUIDE_BLOCK_HOURS }, (_, i) => ({
    show: shows[(offset + i) % shows.length],
    startHour: i * GUIDE_BLOCK_HOURS,
    endHour: (i + 1) * GUIDE_BLOCK_HOURS,
  }));
}

export function currentSlotIndex(date: Date) { return Math.floor(date.getHours() / GUIDE_BLOCK_HOURS); }

export function fmtHour(h: number) { const x = h % 24; return `${x % 12 === 0 ? 12 : x % 12}${x < 12 ? "AM" : "PM"}`; }
