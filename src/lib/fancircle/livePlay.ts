import type { ScoreLeague as League } from "./scores";

// The website's copy of the phone app's expo/lib/livePlay.ts: keep the two the same.
// What the scores feed reports play by play, turned into where the ball goes on a small field, court, rink, diamond or pitch.
// Every position comes from the feed (yard lines, shot spots, puck spots) or from the words of its play text; nothing is made up.
export type Sport = "football" | "basketball" | "hockey" | "baseball" | "soccer";
export const SPORT: Record<League, Sport> = { NFL: "football", CFB: "football", NBA: "basketball", WNBA: "basketball", CBB: "basketball", NHL: "hockey", MLB: "baseball", MLS: "soccer", WCBB: "basketball", EPL: "soccer", LALIGA: "soccer", SERIEA: "soccer", BUND: "soccer", LIGUE1: "soccer", LIGAMX: "soccer", UCL: "soccer", NWSL: "soccer" };
/** A point on the playing surface: `x` along its length (0 left, 1 right), `y` across it (0 top, 1 bottom). */
export type Spot = { x: number; y: number };
/** One trip of the ball. No `from` means "from where it lies". `lift` is how high it flies (0 stays on the ground). */
export type Move = { from?: Spot; to: Spot; lift: number; /** Carried on along the ground afterwards: a run after the catch, a rebound. */ then?: Spot; /** The ball does not stay there: an incomplete pass, a kick wide. */ gone?: boolean };
export type Team = "home" | "away";
export type LivePlay = { id: string; title: string; text: string; side: Team | null; score: boolean; move: Move | null };
/** Football only: where the ball is spotted, the line to gain and the down. */
export type Marker = { ball: number; line: number | null; text: string; side: Team | null };
/** The score and clock as the play-by-play read has them, fresher than the scores list. */
export type Board = { home: string; away: string; detail: string; state: string };
export type LiveState = { sport: Sport; plays: LivePlay[]; marker: Marker | null; board: Board | null };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Feed = any;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

// Football: the feed counts yards from the home team's goal line; the field is 120 yards with both end zones.
export const yardX = (yard: number) => (10 + clamp(yard, -9, 109)) / 120;
const WIDE = 0.27;
export function footballPlay(p: Feed, homeId: string): LivePlay {
  const kind = String(p?.type?.text ?? "Play");
  const text = String(p?.text ?? "");
  const team = p?.start?.team?.id ?? p?.end?.team?.id;
  const side: Team | null = team == null ? null : String(team) === homeId ? "home" : "away";
  const base = { id: String(p?.id), title: kind, text, side, score: Boolean(p?.scoringPlay) };
  const s = num(p?.start?.yardLine);
  let e = num(p?.end?.yardLine);
  if (s == null || e == null || !side) return { ...base, move: null };
  // The home team moves up the yard count, the visitors down it.
  const dir = side === "home" ? 1 : -1;
  const lane = /\bleft\b/i.test(text) ? 1 : /\bright\b/i.test(text) ? -1 : 0;
  const y = 0.5 - lane * dir * WIDE;
  if (/touchdown/i.test(kind) && !/return|interception|fumble|blocked/i.test(kind)) e = dir > 0 ? 104 : -4;
  const at = (yard: number, across = 0.5): Spot => ({ x: yardX(yard), y: across });
  if (/field goal/i.test(kind)) {
    const good = /good/i.test(kind);
    return { ...base, move: { from: at(s - dir * 7), to: at(dir > 0 ? 109 : -9, good ? 0.5 : 0.2), lift: 1, gone: !good } };
  }
  if (/kickoff|punt/i.test(kind)) return s === e ? { ...base, move: null } : { ...base, move: { from: at(s), to: at(e), lift: 1 } };
  if (/pass|interception/i.test(kind)) {
    const from = at(s - dir * 6);
    const deep = /\bdeep\b/i.test(text);
    if (/incompl/i.test(kind)) return { ...base, move: { from, to: at(s + dir * (deep ? 24 : 8), y), lift: deep ? 1 : 0.6, gone: true } };
    if (/interception/i.test(kind)) return { ...base, move: { from, to: at(s + dir * (deep ? 24 : 8), y), lift: deep ? 1 : 0.6, then: at(e, y) } };
    const after = Math.max(0, num(p?.yardsAfterCatch) ?? 0);
    const caught = e - dir * after;
    return { ...base, move: { from, to: at(caught, y), lift: clamp(Math.abs(caught - s) / 22, 0.45, 1), ...(after > 0 ? { then: at(e, y) } : {}) } };
  }
  if (/rush|sack|scramble|kneel/i.test(kind)) return { ...base, move: { from: at(s - dir * 4), to: at(e, /sack/i.test(kind) ? 0.5 : y), lift: 0 } };
  return { ...base, move: s === e ? null : { from: at(s), to: at(e), lift: 0 } };
}
export function footballMarker(p: Feed, homeId: string): Marker | null {
  const end = p?.end;
  const yard = num(end?.yardLine);
  if (yard == null) return null;
  const side: Team | null = end?.team?.id == null ? null : String(end.team.id) === homeId ? "home" : "away";
  const togo = num(end?.distance);
  const line = side && togo != null && togo > 0 ? yard + (side === "home" ? 1 : -1) * togo : null;
  return { ball: yardX(yard), line: line == null || line <= 0 || line >= 100 ? null : yardX(line), text: String(end?.downDistanceText ?? ""), side };
}

// Basketball: the feed gives each shot's spot across the 50 ft floor and its distance out from the basket.
// It does not say which end a team shoots at, so the home team is always drawn at the right basket.
const HOOP = 5.25 / 94;
export const hoop = (side: Team): Spot => ({ x: side === "home" ? 1 - HOOP : HOOP, y: 0.5 });
export function courtSpot(across: number, out: number, side: Team): Spot {
  const along = clamp((5.25 + out) / 94, 0, 1);
  return side === "home" ? { x: 1 - along, y: 1 - across / 50 } : { x: along, y: across / 50 };
}
export function basketballPlay(p: Feed, homeId: string): LivePlay {
  const kind = String(p?.type?.text ?? "Play").replace(/\s+/g, " ");
  const side: Team | null = p?.team?.id == null ? null : String(p.team.id) === homeId ? "home" : "away";
  const made = Boolean(p?.scoringPlay);
  const base = { id: String(p?.id), title: String(p?.shortDescription ?? kind), text: String(p?.text ?? ""), side, score: made };
  if (!side) return { ...base, move: null };
  let across = num(p?.coordinate?.x);
  let out = num(p?.coordinate?.y);
  const free = /free throw/i.test(kind);
  const placed = across != null && out != null && across >= 0 && across <= 50 && out >= 0 && out <= 90;
  // The feed leaves free throws unplaced; the line is always 15 ft from the backboard.
  if (!placed && free) [across, out] = [25, 13.75];
  else if (!placed) return { ...base, move: null };
  const from = courtSpot(across!, out!, side);
  if (!p?.shootingPlay && !free) return { ...base, move: { to: from, lift: 0 } };
  const rim = hoop(side);
  const reach = Math.hypot((from.x - rim.x) * 94, (from.y - rim.y) * 50);
  // A miss comes off the rim towards the side it was shot from.
  const off: Spot = { x: rim.x + (side === "home" ? -0.05 : 0.05), y: clamp(rim.y + (from.y < 0.5 ? -0.16 : 0.16), 0.08, 0.92) };
  return { ...base, move: { from, to: rim, lift: clamp(reach / 24, 0.25, 1), ...(made ? {} : { then: off }) } };
}

// Hockey: the feed places each event on the rink, 100 ft either side of centre ice and 42.5 ft either side of the middle.
export function hockeyPlay(p: Feed, homeId: string): LivePlay {
  const kind = String(p?.type?.text ?? "Play");
  const side: Team | null = p?.team?.id == null ? null : String(p.team.id) === homeId ? "home" : "away";
  const base = { id: String(p?.id), title: kind, text: String(p?.text ?? ""), side, score: Boolean(p?.scoringPlay) };
  const x = num(p?.coordinate?.x);
  const y = num(p?.coordinate?.y);
  if (x == null || y == null || Math.abs(x) > 100 || Math.abs(y) > 43) return { ...base, move: null };
  const from: Spot = { x: (x + 100) / 200, y: (y + 42.5) / 85 };
  if (!/^(goal|shot|missed)$/i.test(kind)) return { ...base, move: { to: from, lift: 0 } };
  const net: Spot = { x: x >= 0 ? 189 / 200 : 11 / 200, y: 0.5 };
  const wide = /missed/i.test(kind);
  return { ...base, move: { from, to: wide ? { x: x >= 0 ? 0.985 : 0.015, y: from.y < 0.5 ? 0.3 : 0.7 } : net, lift: 0, gone: wide } };
}

// Baseball: the feed says in words where a ball was hit; the diamond is drawn with home plate at the bottom.
export const PLATE: Spot = { x: 0.5, y: 0.9 };
const FIELD: [RegExp, Spot][] = [
  [/left center/i, { x: 0.33, y: 0.27 }], [/right center/i, { x: 0.67, y: 0.27 }],
  [/shallow left|to left/i, { x: 0.18, y: 0.34 }], [/shallow center|to center|up the middle/i, { x: 0.5, y: 0.22 }], [/shallow right|to right/i, { x: 0.82, y: 0.34 }],
  [/to shortstop/i, { x: 0.4, y: 0.52 }], [/to second/i, { x: 0.6, y: 0.52 }], [/to third/i, { x: 0.31, y: 0.66 }], [/to first/i, { x: 0.69, y: 0.66 }],
  [/to pitcher/i, { x: 0.5, y: 0.68 }], [/to catcher/i, { x: 0.5, y: 0.94 }],
];
export function baseballPlay(p: Feed): LivePlay {
  const text = String(p?.text ?? "");
  const half = String(p?.period?.type ?? "");
  const side: Team | null = /top/i.test(half) ? "away" : /bottom/i.test(half) ? "home" : null;
  const base = { id: String(p?.id), title: String(p?.alternativeType?.text ?? p?.type?.text ?? "Play"), text, side, score: Boolean(p?.scoringPlay) };
  // Only the batter's own ball: what follows the first comma is about runners.
  const hit = text.split(",")[0] ?? "";
  const spot = FIELD.find(([words]) => words.test(hit))?.[1];
  if (!spot) return { ...base, move: null };
  if (/homered/i.test(hit)) return { ...base, move: { from: PLATE, to: { x: 0.5 + (spot.x - 0.5) * 1.25, y: Math.max(0.02, spot.y - 0.14) }, lift: 1, gone: true } };
  return { ...base, move: { from: PLATE, to: spot, lift: /grounded|bunt/i.test(hit) ? 0 : /lined/i.test(hit) ? 0.35 : 0.85 } };
}

// Soccer: the feed gives no ball position, only words such as "from the centre of the box"; the home side attacks the right goal.
function shotFrom(text: string, side: Team): Spot | null {
  const out = /very close range|six yard box/i.test(text) ? 0.05 : /outside the box/i.test(text) ? 0.22 : /long range|more than \d+ yards/i.test(text) ? 0.32 : /the box|penalty/i.test(text) ? 0.11 : null;
  if (out == null) return null;
  const wide = /from the left|left side of/i.test(text) ? 1 : /from the right|right side of/i.test(text) ? -1 : 0;
  // A team's left is the top of the pitch when it attacks to the right.
  return side === "home" ? { x: 1 - out, y: 0.5 - wide * 0.2 } : { x: out, y: 0.5 + wide * 0.2 };
}
export function soccerPlay(c: Feed, homeName: string): LivePlay {
  const play = c?.play;
  const kind = String(play?.type?.type ?? "");
  const text = String(c?.text ?? play?.text ?? "");
  const name = String(play?.team?.displayName ?? "").toLowerCase();
  const home = homeName.toLowerCase();
  const side: Team | null = !name ? null : home.startsWith(name) || name.startsWith(home) ? "home" : "away";
  const goal = /^goal|penalty---scored/.test(kind);
  const base = { id: String(play?.id ?? `c${c?.sequence}`), title: String(play?.type?.text ?? "Update"), text, side, score: goal };
  if (!side || !(goal || /^shot|penalty/.test(kind))) return { ...base, move: null };
  const from = shotFrom(text, side);
  const mouth: Spot = { x: side === "home" ? 0.985 : 0.015, y: 0.5 };
  if (goal) return { ...base, move: { ...(from ? { from } : {}), to: mouth, lift: 0.3 } };
  const off = /off-target/.test(kind);
  const stop: Spot = off ? { x: mouth.x, y: /left/i.test(text.split("is ")[1] ?? "") ? 0.3 : 0.7 } : { x: side === "home" ? 0.955 : 0.045, y: 0.5 };
  return { ...base, move: { ...(from ? { from } : {}), to: stop, lift: 0.3, gone: off } };
}

/** How many of the latest plays the screens keep. */
export const KEPT = 40;
/** The plays of one game, oldest first, from the feed's game summary. */
export function liveState(league: League, d: Feed): LiveState {
  const sport = SPORT[league];
  const sides: Feed[] = d?.header?.competitions?.[0]?.competitors ?? [];
  const homeSide = sides.find((c) => c?.homeAway === "home");
  const homeId = String(homeSide?.id ?? "");
  let plays: LivePlay[] = [];
  let marker: Marker | null = null;
  if (sport === "football") {
    const drives: Feed[] = [...(d?.drives?.previous ?? [])];
    const now = d?.drives?.current;
    if (now && !drives.some((x) => x?.id === now.id)) drives.push(now);
    const all: Feed[] = drives.flatMap((x) => (Array.isArray(x?.plays) ? x.plays : [])).filter((p) => p?.id != null);
    const seen = new Set<string>();
    const raw = all.filter((p) => !seen.has(String(p.id)) && seen.add(String(p.id)));
    plays = raw.map((p) => footballPlay(p, homeId));
    // A timeout or the end of a quarter carries no spot: the ball stays where the last spotted play left it.
    const spotted = [...raw].reverse().find((p) => num(p?.end?.yardLine) != null);
    marker = spotted ? footballMarker(spotted, homeId) : null;
  } else if (sport === "soccer") {
    const lines: Feed[] = [...(d?.commentary ?? [])].sort((a, b) => (a?.sequence ?? 0) - (b?.sequence ?? 0));
    plays = lines.filter((c) => c?.text).map((c) => soccerPlay(c, String(homeSide?.team?.displayName ?? "")));
  } else {
    const raw: Feed[] = (d?.plays ?? []).filter((p: Feed) => p?.id != null && p?.text);
    plays = sport === "basketball" ? raw.map((p) => basketballPlay(p, homeId)) : sport === "hockey" ? raw.map((p) => hockeyPlay(p, homeId)) : raw.filter((p) => p?.type?.type === "play-result").map(baseballPlay);
  }
  const awaySide = sides.find((c) => c?.homeAway === "away");
  const status = d?.header?.competitions?.[0]?.status?.type;
  const board: Board | null = homeSide && awaySide && status ? { home: String(homeSide.score ?? ""), away: String(awaySide.score ?? ""), detail: String(status.shortDetail ?? ""), state: String(status.state ?? "") } : null;
  return { sport, plays: plays.slice(-KEPT), marker, board };
}
