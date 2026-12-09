// Sorts real video stories from the sports news feed into the kinds of feed videos the owner asked for. Display-only; nothing is stored.
import { mediaClip, newsMedia } from "./highlightFeed";
import { SCORE_FEEDS, type Highlight, type ScoreLeague } from "./scores";
import { shuffled } from "./shuffle";

export type MomentKind = "trending" | "reaction" | "athlete" | "debate" | "behind";
export const MOMENT_LABELS: Record<MomentKind, string> = { trending: "Trending moment", reaction: "Fan reaction", athlete: "Athlete video", debate: "Sports debate", behind: "Behind the scenes" };
/** Sample fan clips carry these two labels; real ones need fans' own uploads. */
export const RECAP_LABEL = "Watch-party recap";
export const FAN_REACTION_LABEL = MOMENT_LABELS.reaction;

const SKIP = /fantasy|game highlights|full highlights|\bpreview\b|\bwaived\b|get ready for|\bIDP\b/i;
const BEHIND = /behind[- ]the[- ]scenes|mic'?d up|all[- ]access|locker room|\binside\b|trailer|sideline|\bfilm\b|tunnel|\barriv|warm-?ups?|at practice|training camp|day in the life/i;
const REACTION = /\bfans?\b|crowd|student section|storms? the|\bchants?\b|go(es)? wild|erupts?/i;
const DEBATE = /\?|\bdebates?\b|^stephen a|hot take|disagree|\bshould\b|\bbetter\b|overrated|underrated|\bquestions\b|contender/i;
const ATHLETE = / on (his|her|their|the|tying|winning|losing|being|what|how|why)\b|\breacts?\b|\breflects?\b|\bpraises?\b|journey|\btalks?\b|discuss|\bdescribes?\b|\breveals?\b|interview|press conference|postgame|opens up|\bto McAfee\b/i;
const PUNDIT = /^[A-Z][\w.'’ -]{2,30}: /;
const TRENDING = /takes? down|\bbeats?\b|\bwins?\b|\bstuns?\b|\brecord\b|\badvance|game-winn|buzzer|walk-off|\bupset|comeback|\bdunk|touchdown|\bgoals?\b|hat trick|\bhomer|knocks? out|hall of fame/i;

/** Which kind of feed video a headline is, or null for stories that are none of them (fantasy tips, full-game reels, roster news). */
export function momentKind(title: string): MomentKind | null {
  if (SKIP.test(title)) return null;
  if (BEHIND.test(title)) return "behind";
  if (REACTION.test(title)) return "reaction";
  if (DEBATE.test(title)) return "debate";
  if (ATHLETE.test(title)) return "athlete";
  if (PUNDIT.test(title)) return "debate";
  return TRENDING.test(title) ? "trending" : null;
}

/** A balanced pick: at most `perKind` of each kind and `max` in all, in the order given. */
export function pickMoments<T extends { headline: string }>(items: T[], perKind = 2, max = 6): { item: T; kind: MomentKind }[] {
  const count: Partial<Record<MomentKind, number>> = {}; const out: { item: T; kind: MomentKind }[] = [];
  for (const item of items) {
    const kind = momentKind(item.headline);
    if (!kind || (count[kind] ?? 0) >= perKind || out.length >= max) continue;
    count[kind] = (count[kind] ?? 0) + 1; out.push({ item, kind });
  }
  return out;
}

export type Moment = { kind: MomentKind; league: ScoreLeague; clip: Highlight };
/** A new draw of a league's moment videos on every visit. Empty when the news feed has none right now. */
export async function loadMoments(league: ScoreLeague): Promise<Moment[]> {
  const picked = pickMoments(shuffled(await newsMedia(SCORE_FEEDS[league])));
  const clips = await Promise.all(picked.map(async ({ item, kind }) => { const clip = await mediaClip(item); return clip ? { kind, league, clip } : null; }));
  return clips.filter((m): m is Moment => m !== null);
}
