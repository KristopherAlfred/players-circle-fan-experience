// Dates the way fans say them, as a range of Eastern days: "this weekend", "in January", "the 26th", "next Friday", "1/10".
import { findDays } from "./intent";
/** `multi` covers more than two days; `far` is past what the everyday feeds already hold, or in the past. */
export type Range = { from: string; to: string; label: string; multi: boolean; far: boolean };
const DAY = 86400_000, MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
export function findRange(text: string, now: number): Range | null {
  const t = ` ${text.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9/]+/g, " ").trim()} `, today = new Date(now).toLocaleDateString("en-CA", { timeZone: "America/New_York" }), base = Date.parse(`${today}T12:00:00Z`), key = (at: number) => new Date(at).toISOString().slice(0, 10), week = new Date(base).getUTCDay(), [y = 0, mo = 1] = today.split("-").map(Number);
  const make = (from: string, to: string, label: string): Range => ({ from, to, label, multi: Date.parse(to) - Date.parse(from) > 2 * DAY, far: from < today || Date.parse(from) - Date.parse(today) > 6 * DAY });
  const on = (m: number, d: number) => { let year = y; if (m < mo - 3) year++; const k = `${year}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`; return new Date(`${k}T12:00:00Z`).getUTCDate() === d ? k : null; };
  const one = (k: string | null) => k ? make(k, k, `on ${new Date(`${k}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" })}`) : null;
  if (/ christmas eve /.test(t)) return one(on(12, 24)); if (/ (christmas|xmas) /.test(t)) return one(on(12, 25)); if (/ new years eve /.test(t)) return one(on(12, 31)); if (/ new years( day)? /.test(t)) return one(`${mo === 1 && today.endsWith("-01") ? y : y + 1}-01-01`);
  const slash = t.match(/ (\d{1,2})\/(\d{1,2})(?:\/\d{2,4})? /); if (slash && +slash[1]! <= 12) return one(on(+slash[1]!, +slash[2]!));
  const m = MONTHS.findIndex(n => n === "may" ? / (in|on|this|next) may | may \d/.test(t) : n === "march" ? / (in|on|this|next) march | march \d/.test(t) : new RegExp(` ${n} | ${n.slice(0, 3)} \\d| in ${n.slice(0, 3)} `).test(t));
  if (m >= 0) { const d = t.match(new RegExp(` ${MONTHS[m]!.slice(0, 3)}[a-z]* (\\d{1,2})(?:st|nd|rd|th)? `)); if (d) return one(on(m + 1, +d[1]!)); let year = y; if (m + 1 < mo - 3) year++; const first = `${year}-${String(m + 1).padStart(2, "0")}-01`, last = key(Date.UTC(year, m + 1, 0, 12)), start = first < today && last >= today ? today : first; return make(start, last, `in ${MONTHS[m]![0]!.toUpperCase()}${MONTHS[m]!.slice(1)}`); }
  const nth = t.match(/ (?:the )(\d{1,2})(?:st|nd|rd|th) /); if (nth) { const d = +nth[1]!, here = on(mo, d); return one(here && here >= today ? here : on(mo === 12 ? 1 : mo + 1, d)); }
  if (/ next month /.test(t)) { const first = Date.UTC(y, mo, 1, 12); return make(key(first), key(Date.UTC(y, mo + 1, 0, 12)), "next month"); }
  if (/ this month /.test(t)) return make(today, key(Date.UTC(y, mo, 0, 12)), "this month");
  if (/ next weekend /.test(t)) { const sat = base + ((6 - week + 7) % 7 + 7) * DAY; return make(key(sat), key(sat + DAY), "next weekend"); }
  if (/ next week /.test(t)) { const mon = base + (((1 - week + 7) % 7) || 7) * DAY; return make(key(mon), key(mon + 6 * DAY), "next week"); }
  if (/ (this week|next few days|coming up|upcoming|soon) /.test(t)) return make(today, key(base + 6 * DAY), "in the next week");
  if (/ last week /.test(t)) return make(key(base - 7 * DAY), key(base - DAY), "in the last week");
  const days = findDays(text, now); return days.length ? make(days[0]!.key, days[days.length - 1]!.key, days[0]!.label) : null;
}
