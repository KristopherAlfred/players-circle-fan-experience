import { eventPriority } from "./eventPresentation";
type RowEvent = { id: string; title?: string; status: string; starts_at: string | null; page?: unknown };
const LIVE_WINDOW_MS = 6 * 60 * 60 * 1000;
const hasSponsor = (e: RowEvent) => (((e.page ?? {}) as { sponsors?: { name?: string }[] }).sponsors ?? []).some(s => s.name?.trim());

/** Splits events into distinct discovery rows so the same event is not repeated. */
export function eventRows<T extends RowEvent>(events: T[], now = Date.now()) {
  const published = events.filter(e => e.status === "published");
  const t = (e: T) => (e.starts_at ? new Date(e.starts_at).getTime() : NaN);
  const live = published.filter(e => t(e) <= now && now - t(e) < LIVE_WINDOW_MS);
  const featured = published.filter(e => hasSponsor(e) && !live.includes(e));
  const upcoming = published.filter(e => t(e) > now && !featured.includes(e)).sort((a, b) => t(a) - t(b));
  const drafts = events.filter(e => e.status !== "published");
  const first = (xs: T[]) => [...xs].sort((a, b) => eventPriority(a.title ?? "") - eventPriority(b.title ?? ""));
  return { featured: first(featured), live: first(live), upcoming: first(upcoming), drafts: first(drafts) };
}
