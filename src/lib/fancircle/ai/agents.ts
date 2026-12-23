// The eight specialists behind the one companion. Each reads an existing FanCircle source and reports what it found.
// None of them books, buys or sends anything: those steps always wait for the fan's own confirmation in the interface.
import { cityOf, watchPartiesNear } from "../discoverHome";
import { filterDiscoveryEvents } from "../eventDiscovery";
import { NO_INTERESTS } from "../fanInterests";
import { callName } from "./names";
import { PLAYERS_CIRCLE_ATHLETES } from "../playersCircleAthletes";
import { gameDay } from "../reservations";
import type { ScoreGame, ScoreLeague } from "../scores";
import { scheduleLeague, scheduleWindow } from "../teamSchedule";
import { gameTimeET, matchupTitle, mergeGames, upcomingTicketGames } from "../tickets";
import { gameKey, rankVenues } from "../whereToWatch";
import type { AgentId, AgentResult, Block, Plan, PlanStop, Services, Topic } from "./types";

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const plays = (g: ScoreGame, name: string) => same(g.home.name, name) || same(g.away.name, name);
const todayOf = (now: number) => new Date(now).toLocaleDateString("en-CA", { timeZone: "America/New_York" });
const when = (topic: Topic) => topic.days[0] ? ` ${topic.days[0].label}` : "";
const cityFor = (topic: Topic, s: Services) => topic.city ?? s.fan.city;
const HELP = "The scores feed isn't answering right now. Try again in a minute, or open Game Tickets.";

async function allGames(s: Services): Promise<ScoreGame[]> { const [a, b] = await Promise.all([s.scores(), s.upcoming()]); return mergeGames(a, b); }
/** Finished days are read one at a time; the usual feeds only look ahead. */
const isPast = (topic: Topic, s: Services) => topic.days.length > 0 && topic.days.every(d => d.key < todayOf(s.now));
const pastGames = async (topic: Topic, s: Services) => (await Promise.all(topic.days.slice(0, 3).map(d => s.day(d.key)))).flat();
function narrow(games: ScoreGame[], topic: Topic): ScoreGame[] {
  return games.filter(g => (!topic.team || plays(g, topic.team.name)) && (!topic.league || g.league === topic.league) && (!topic.days.length || topic.days.some(d => d.key === gameDay(g.date))));
}
/** The fan's teams first, then their leagues, then soonest. */
function forFan(games: ScoreGame[], s: Services): ScoreGame[] {
  const rank = (g: ScoreGame) => (s.fan.teams.some(t => plays(g, t)) ? 2 : 0) + (s.fan.leagues.includes(g.league) ? 1 : 0);
  return games.map((g, i) => ({ g, i })).sort((a, b) => rank(b.g) - rank(a.g) || a.i - b.i).map(x => x.g);
}
const result = (agent: AgentId, say: string, blocks: Block[] = [], ok = true): AgentResult => ({ agent, ok, say, blocks });

const leagueFor = (topic: Topic, s: Services): ScoreLeague | null => (topic.team ? scheduleLeague(topic.team.sourceUrl) : null) ?? topic.league ?? s.fan.leagues[0] ?? null;
const nth = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
export async function standingsAgent({ topic }: Plan, s: Services): Promise<AgentResult> {
  const league = leagueFor(topic, s); if (!league) return result("sports", "Which league's standings do you want?", [{ kind: "ideas", title: "Try", ideas: ["NFL standings", "NBA standings", "NHL standings"] }]);
  const all = await s.standings(league), name = topic.team?.name ?? null, own = name ? all.filter(g => g.rows.some(r => same(r.team, name))) : [];
  if (!all.length) return result("sports", `The feed has no ${league} standings right now.`);
  const row = own[0]?.rows.find(r => same(r.team, name!));
  return result("sports", row ? `The ${callName(row.team)} are ${row.record}, ${nth(row.place)} in the ${own[0]!.name}.${row.streak ? ` Current streak: ${row.streak}.` : ""}` : `Here's how the ${league} looks right now.`, [{ kind: "standings", title: `${league} standings`, mark: name, groups: own.length ? own : all }]);
}
export async function newsAgent({ topic }: Plan, s: Services): Promise<AgentResult> {
  const league = leagueFor(topic, s); if (!league) return result("sports", "Which team or league do you want news on?", [{ kind: "ideas", title: "Try", ideas: ["NFL news", "NBA news"] }]);
  const stories = await s.news(league, topic.team), who = topic.team ? callName(topic.team.name) : league;
  return stories.length ? result("sports", `The latest ${who} headlines, from ESPN.`, [{ kind: "news", title: `${who} news`, stories }]) : result("sports", `No fresh ${who} stories in the feed right now.`);
}
export async function injuriesAgent({ topic }: Plan, s: Services): Promise<AgentResult> {
  const league = leagueFor(topic, s), team = topic.team; if (!team || !league) return result("sports", "Which team's injury report do you want?", [{ kind: "ideas", title: "Try", ideas: s.fan.teams.slice(0, 2).map(t => `${callName(t)} injuries`) }]);
  const list = await s.injuries(league, team.name), us = callName(team.name);
  if (list === null) return result("sports", `The feed doesn't carry a ${league} injury report, so I can't say who's out.`);
  return list.length ? result("sports", `${list.length === 1 ? "One player is" : `${list.length} players are`} on the ${us} injury report.`, [{ kind: "injuries", title: `${us} injury report`, injuries: list }]) : result("sports", `Nobody is listed on the ${us} injury report right now.`);
}

export async function sportsAgent(plan: Plan, s: Services): Promise<AgentResult> {
  const { topic } = plan;
  if (plan.about === "standings") return standingsAgent(plan, s); if (plan.about === "news") return newsAgent(plan, s); if (plan.about === "injuries") return injuriesAgent(plan, s);
  if (topic.team && !topic.days.length) {
    const team = topic.team, us = callName(team.name);
    const [today, season] = await Promise.all([s.scores().catch(() => []), s.schedule(team).catch(() => null)]);
    const now = today.find(g => plays(g, team.name)), ahead = season ? scheduleWindow(season, s.now, 4, 2) : [];
    if (!now && !ahead.length) return result("sports", season === null ? HELP : `I don't see any ${us} games on the schedule right now.`, [], season !== null);
    const next = ahead.find(g => g.state === "pre"), live = now?.state === "in", last = ahead.filter(g => g.state === "post" && g.result).pop();
    const line = plan.about === "results" && !live && last ? `The ${us} ${last.result!.startsWith("W") ? "won" : last.result!.startsWith("L") ? "lost" : "finished"} their last one, ${last.result!.slice(2)} ${last.home ? "at home to" : "away at"} ${last.opponent}.` : live ? `The ${us} are playing right now.${next ? ` After this: ${next.home ? "home to" : "away at"} ${next.opponent}, ${gameTimeET(next.date)}.` : ""}` : next ? `Next up for the ${us}: ${next.home ? "home to" : "away at"} ${next.opponent}, ${gameTimeET(next.date)}.` : `Here's how the ${us} have been doing.`;
    return result("sports", line, [...(now ? [{ kind: "games" as const, title: live ? "Live now" : "Today", games: [now] }] : []), ...(ahead.length ? [{ kind: "schedule" as const, title: `${us} schedule`, team, games: ahead }] : [])]);
  }
  const past = isPast(topic, s), games = narrow(past ? await pastGames(topic, s) : topic.days.length ? await allGames(s) : await s.scores(), topic);
  if (!games.length) return result("sports", topic.team ? `No ${callName(topic.team.name)} game${when(topic)}.` : `I don't see any ${topic.league ? `${topic.league} ` : ""}games${when(topic) || " in the scores feed right now"}.`);
  const live = games.filter(g => g.state === "in").length;
  return result("sports", live ? `${live} ${live === 1 ? "game is" : "games are"} live right now.` : past ? `Here's how it went${when(topic)}.` : `Here's what's on${when(topic)}.`, [{ kind: "games", title: live ? "Live and today" : "Games", games: (live ? [...games.filter(g => g.state === "in"), ...forFan(games.filter(g => g.state !== "in"), s)] : forFan(games, s)).slice(0, 6) }]);
}

export async function ticketAgent({ topic }: Plan, s: Services): Promise<AgentResult> {
  const pool = upcomingTicketGames(await allGames(s)); let games = narrow(pool, topic), say = "";
  if (topic.city && !topic.team) games = games.filter(g => g.city && same(cityOf(g.city), topic.city!));
  games = topic.team || topic.city ? games : forFan(games, s);
  const who = topic.team ? `${callName(topic.team.name)} ` : topic.league ? `${topic.league} ` : "", place = topic.city && !topic.team ? ` in ${topic.city}` : "";
  if (!games.length) return result("tickets", pool.length ? `No ${who}games${place}${when(topic) || " in the next seven days"}. Try another team or day.` : HELP, [], pool.length > 0);
  say = `${games.length === 1 ? "One" : `${Math.min(games.length, 5)}`} ${who}${games.length === 1 ? "game" : "games"}${place}${when(topic)} you can get to. SeatGeek handles seats and checkout.`;
  return result("tickets", say, [{ kind: "tickets", title: "Ticket options", games: games.slice(0, 5) }]);
}

export async function partyAgent({ topic, map }: Plan, s: Services): Promise<AgentResult> {
  const today = todayOf(s.now), city = cityFor(topic, s);
  const found = watchPartiesNear({ city, query: topic.team?.name ?? "", today, teamNames: s.fan.teams, interests: NO_INTERESTS }, 60, !topic.city);
  const ahead = found.items.filter(c => (!c.event.date || c.event.date >= today) && (!topic.days.length || topic.days.some(d => d.key === c.event.date)) && (!topic.city || same(c.event.city, topic.city)));
  const events = filterDiscoveryEvents({ city: topic.city ?? "", kind: "community", ...(topic.team ? { team: topic.team.name } : {}) }).filter(e => (!e.date || e.date >= today) && e.location);
  const mapped: Block[] = map && events.length ? [{ kind: "map", title: "On the map", events: events.slice(0, 20) }] : [];
  const who = topic.team ? `${callName(topic.team.name)} ` : "", where = topic.city ? ` in ${topic.city}` : "";
  if (!ahead.length) return result("parties", `No ${who}watch parties${where}${when(topic)} yet. Want to be the first to host one?`, [...mapped, { kind: "ideas", title: "Try", ideas: [`Host a ${who}watch party${where}`, `Find a sports bar${topic.city ? where : ` in ${city}`}`] }]);
  return result("parties", `I found ${ahead.length === 1 ? "a watch party" : `${Math.min(ahead.length, 5)} watch parties`}${where || (found.local ? ` around ${city}` : "")}. These are sample listings until hosts go live.`, [{ kind: "parties", title: "Watch parties", parties: ahead.slice(0, 5) }, ...mapped]);
}

export async function restaurantAgent({ topic }: Plan, s: Services): Promise<AgentResult> {
  const city = cityFor(topic, s), found = await s.venues(city, "sports bar");
  if (!found.ok) return result("restaurants", `Restaurant search isn't connected here yet, so I can't list places in ${city}. Where to Watch will have them once Google Maps is set up.`, [{ kind: "ideas", title: "Try instead", ideas: [`Watch parties in ${city}`, "What games are on today?"] }], false);
  if (!found.venues.length) return result("restaurants", `Google didn't return any sports bars in ${city}. Try a bigger city nearby.`);
  const game = topic.team ? (await s.scores().catch(() => [])).find(g => plays(g, topic.team!.name) && g.state !== "post") : undefined;
  return result("restaurants", `Top-rated spots in ${city}, from Google. Call ahead: no venue has confirmed it's showing ${game ? "this game" : "a game"}.`, [{ kind: "venues", title: `Where to watch in ${city}`, city, venues: rankVenues(found.venues).slice(0, 5).map(r => r.venue), game: game ? gameKey(game) : null }]);
}

export async function communityAgent({ topic }: Plan, s: Services): Promise<AgentResult> {
  const all = s.circles(), teams = topic.team ? [topic.team.name] : s.fan.teams, city = topic.city;
  const score = (c: (typeof all)[number]) => { const text = `${c.name} ${c.category} ${c.description}`.toLowerCase(); return teams.reduce((n, t) => n + (text.includes(t.toLowerCase()) || text.includes(`${callName(t).toLowerCase()} fan`) ? 3 : 0), 0) + (city && text.includes(city.toLowerCase()) ? 2 : 0); };
  const ranked = all.map((c, i) => ({ c, i, n: score(c) })).filter(x => x.n > 0).sort((a, b) => b.n - a.n || a.i - b.i).map(x => x.c), circles = (ranked.length ? ranked : all).slice(0, 5);
  return result("community", ranked.length ? `These circles fit ${topic.team ? `${callName(topic.team.name)} fans` : city ? `fans in ${city}` : "you"}. Joining is free.` : "Pick a circle that feels like you. Joining is free.", [{ kind: "circles", title: "Your circles", circles }]);
}

export async function athleteAgent({ topic }: Plan): Promise<AgentResult> {
  const athletes = topic.athlete ? [topic.athlete] : PLAYERS_CIRCLE_ATHLETES;
  return result("athletes", topic.athlete ? `Here's what Players Circle has with ${topic.athlete.name}. It's a design preview, not a live event.` : "Players Circle brings you closer to these athletes. The events are design previews for now.", [{ kind: "athletes", title: "Athlete events", athletes }]);
}

export async function hostAgent({ topic }: Plan, s: Services): Promise<AgentResult> {
  const pool = narrow(upcomingTicketGames(await allGames(s).catch(() => [])), { ...topic, city: null }), game = (topic.team || topic.days.length ? pool : forFan(pool, s))[0] ?? null;
  return result("host", game ? `Let's host ${matchupTitle(game)}. Check the details, and nothing is saved until you confirm.` : "Let's set it up. You can choose the game later, and nothing is saved until you confirm.", [{ kind: "host", title: "Your event", game, guests: topic.guests ?? 10, city: cityFor(topic, s) }]);
}

const clock = (iso: string, minutes: number) => new Date(Date.parse(iso) + minutes * 60_000).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/New_York" });
/** A day built around a real game time. Only the start time is a fact; the rest are suggested times. */
export function planStops(game: ScoreGame, city: string, party: { id: string; title: string } | undefined, atHome: boolean): PlanStop[] {
  const at = game.date; const time = (m: number) => at ? clock(at, m) : "Before";
  return [
    { when: time(-150), title: atHome ? "Get your crew together" : "Meet your crew", note: `Food and a warm-up near ${atHome && game.venue ? game.venue : city}.`, to: "watch" },
    atHome ? { when: time(-60), title: "Head inside", note: `Doors and security${game.venue ? ` at ${game.venue}` : ""} take time.`, to: "tickets", id: gameKey(game) } : party ? { when: time(-45), title: party.title, note: "Sample watch party. Check the details before you go.", to: "party", id: party.id } : { when: time(-45), title: "Grab your seats", note: "Get a table with a good view of the screen.", to: "watch" },
    { when: time(0), title: `${matchupTitle(game)}`, note: `${gameTimeET(game.date)}${game.venue ? ` · ${game.venue}` : ""}` },
    { when: "After", title: "Talk it over with your circle", note: "Win or lose, that's where the good stories are.", to: "circle" },
  ];
}
export async function plannerAgent(plan: Plan, s: Services): Promise<AgentResult> {
  const { topic } = plan, city = cityFor(topic, s), pool = narrow(upcomingTicketGames(await allGames(s)), { ...topic, city: null });
  const game = topic.team ? pool[0] : forFan(pool, s)[0];
  if (!game) return result("planner", `I couldn't find ${topic.team ? `a ${callName(topic.team.name)} game` : "a game"}${when(topic) || " in the next seven days"} to plan around. Pick a team or day and I'll build it.`, [{ kind: "ideas", title: "Try", ideas: ["What games are on this weekend?", `Watch parties in ${city}`, "Find my circle"] }], pool.length > 0);
  const home = !!game.city && same(cityOf(game.city), city), team = topic.team?.name ?? [game.home.name, game.away.name].find(n => s.fan.teams.some(t => same(t, n)));
  const [party, places] = await Promise.all([partyAgent({ ...plan, map: false, topic: { ...topic, days: [], city: topic.city } }, s), home ? null : restaurantAgent({ ...plan, topic: { ...topic, city } }, s).catch(() => null)]);
  const parties = party.blocks.flatMap(b => b.kind === "parties" ? b.parties : []).filter(c => !team || c.event.teams.includes(team)).filter(c => same(c.event.city, city)), first = parties[0];
  const blocks: Block[] = [{ kind: "itinerary", title: "Your game day", game, stops: planStops(game, city, first ? { id: first.party.id, title: first.party.title } : undefined, home) }];
  if (home) blocks.push({ kind: "tickets", title: "Tickets", games: [game] });
  blocks.push(...(places?.blocks.filter(b => b.kind === "venues") ?? []));
  blocks.push(inviteBlock(plan, game));
  return result("planner", `Here's a plan for ${matchupTitle(game)}${home ? "" : `, watching from ${city}`}. The game time is real; the rest are suggestions you can change.`, blocks);
}

export function inviteBlock({ topic }: Plan, game: ScoreGame | null): Block {
  const team = topic.team ? `the ${callName(topic.team.name)}` : null;
  return { kind: "invite", title: "Invite your group", path: game ? `/games/${game.league}/${game.eventId}` : topic.team ? `/teams/${topic.team.id}` : "/discover", text: game ? `Game plan: ${matchupTitle(game)}, ${gameTimeET(game.date)}. You in?` : team ? `Watching ${team} together. You in?` : "Let's catch a game together. You in?" };
}

export const RUN: Record<AgentId, (plan: Plan, s: Services) => Promise<AgentResult>> = { planner: plannerAgent, tickets: ticketAgent, community: communityAgent, parties: partyAgent, restaurants: restaurantAgent, host: hostAgent, sports: sportsAgent, athletes: athleteAgent };
