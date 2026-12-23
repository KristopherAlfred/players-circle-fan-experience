// What the companion can do for a fan, described once for the language model and carried out here in the app.
// Reading and showing happens at once. Anything with a consequence (tickets, saving, inviting, RSVPs) only puts a card on
// screen, and waits for the fan's own second tap.
import { teamFanCircle } from "../teamContent";
import { TEAM_PROFILES } from "../teamCatalog";
import { callName } from "./names";
import { DISCOVERY_EVENTS, formatEventDate } from "../eventDiscovery";
import { gameTimeET, matchupTitle } from "../tickets";
import { scheduleLeague } from "../teamSchedule";
import { milesBetween, milesLabel, rankVenues } from "../whereToWatch";
import { cityOf } from "../discoverHome";
import { gameDay } from "../reservations";
import { planTrip, savedTrips, stepsOf } from "./trips";
import { athleteEvents } from "../playersCircleAthletes";
import type { ScoreGame, ScoreLeague } from "../scores";
import type { Reservation } from "../reservations";
import { athleteAgent, communityAgent, hostAgent, injuriesAgent, newsAgent, partyAgent, plannerAgent, sportsAgent, standingsAgent, ticketAgent } from "./agents";
import { callThem, forget, forgetAll, forgetName, memory, remember } from "./memory";
import { findDays, findTeam, NO_TOPIC, planFor } from "./intent";
import type { Venue } from "../whereToWatch";
import type { CompanionPrefs } from "./companion";
import type { AgentId, AgentResult, Block, Day, Plan, Services } from "./types";

type Schema = { type: "object"; properties: Record<string, unknown>; required?: string[] };
export type ToolSpec = { name: string; description: string; inputSchema: Schema };
const text = (description: string) => ({ type: "string", description });
const TEAM = text("Full team name, such as 'Chicago Bulls'"), CITY = text("City name"), WHEN = text("A day in plain words or YYYY-MM-DD: 'yesterday', 'today', 'tomorrow', 'this weekend', 'friday', '2026-12-28'"), LEAGUE = { type: "string", enum: ["NFL", "NBA", "NHL", "WNBA", "MLB", "CFB", "CBB", "MLS"] };
const obj = (properties: Record<string, unknown>, required: string[] = []): Schema => ({ type: "object", properties, ...(required.length ? { required } : {}) });

export const PAGES = { home: "/feed", discover: "/discover", circles: "/circles", players: "/player-circle", profile: "/profile", tickets: "/tickets", where_to_watch: "/where-to-watch", my_events: "/my-events", my_deals: "/my-deals", book_a_table_or_party: "/watch-parties/new", team: "/teams/", game: "/games/", circle: "/circles/", watch_party: "/watch-parties/" } as const;
export type PageName = keyof typeof PAGES;

export const TOOLS: ToolSpec[] = [
  { name: "get_games", description: "Finds games: live scores, schedules, past results, or any search. With a team and nothing else: its game today, last results and next games. Give from and to for a range such as next month (a team's whole season is searchable; without a team, up to 10 days), home_only for home games, city for where it's played, opponent for games against one team. Shows a card.", inputSchema: obj({ team: TEAM, league: LEAGUE, when: WHEN, from: text("First day, YYYY-MM-DD"), to: text("Last day, YYYY-MM-DD"), home_only: { type: "boolean" }, city: CITY, opponent: text("Another team") }) },
  { name: "get_game_details", description: "One game up close: score by period, top performers with their stat lines, season series, recap, and win chance while live. Needs the id from get_games. Shows a card.", inputSchema: obj({ id: text("LEAGUE/eventId, like NBA/4015") }, ["id"]) },
  { name: "get_standings", description: "Current standings: records, place, streaks, last ten, home and road. Give a team for its conference or a league for all of it. Shows a card.", inputSchema: obj({ team: TEAM, league: LEAGUE }) },
  { name: "get_injuries", description: "A team's current injury report. Shows a card.", inputSchema: obj({ team: TEAM }, ["team"]) },
  { name: "get_news", description: "Latest headlines with short summaries for a team or league: trades, form, big stories. Shows a card.", inputSchema: obj({ team: TEAM, league: LEAGUE }) },
  { name: "find_tickets", description: "Upcoming games to attend, with a button to SeatGeek the fan must confirm. No prices are known. Shows cards.", inputSchema: obj({ team: TEAM, city: CITY, league: LEAGUE, when: WHEN }) },
  { name: "find_watch_parties", description: "Fan watch parties, optionally on a map. Shows cards.", inputSchema: obj({ team: TEAM, city: CITY, when: WHEN, map: { type: "boolean" } }) },
  { name: "find_places", description: "Real restaurants, bars or hotels from Google with ratings, price and whether they're open. Say what kind in query, using what you know the fan likes. Use near_me when they want places around them, beside for a stadium or landmark, or a city. Shows cards.", inputSchema: obj({ query: text("Such as 'deep dish pizza', 'sports bar', 'vegan', 'family friendly'"), kind: { type: "string", enum: ["food", "hotel"] }, near_me: { type: "boolean" }, beside: text("Stadium or landmark"), city: CITY }) },
  { name: "plan_trip", description: "The whole trip for one game: tickets, getting there, hotel and food, with dates worked out and a button to book each part on the provider's site. Needs the id from get_games. Use it when the fan wants to go to a game and more than tickets. Shows a card they can save.", inputSchema: obj({ game_id: text("LEAGUE/eventId"), from_city: text("Where they travel from; leave out for their own city"), nights: { type: "integer", minimum: 0, maximum: 10 }, people: { type: "integer", minimum: 1, maximum: 20 }, food: text("Food they like") }, ["game_id"]) },
  { name: "find_circles", description: "Fan communities for a team or city, with ids for join_circle. Shows cards.", inputSchema: obj({ team: TEAM, city: CITY }) },
  { name: "get_athletes", description: "Players Circle athletes and their events. Shows cards.", inputSchema: obj({ name: text("Athlete name, or leave out for all") }) },
  { name: "plan_game_day", description: "A timed plan around the next real game, with tickets or places and an invite. Shows cards.", inputSchema: obj({ team: TEAM, city: CITY, when: WHEN }) },
  { name: "draft_event", description: "A watch party the fan can host: shows a card to check and save. Saves nothing itself.", inputSchema: obj({ team: TEAM, city: CITY, when: WHEN, guests: { type: "integer", minimum: 2, maximum: 60 } }) },
  { name: "draft_invite", description: "An invite message the fan can edit and share. Sends nothing itself.", inputSchema: obj({ message: text("The invite, in the fan's voice, under 200 characters") }, ["message"]) },
  { name: "rsvp", description: "Shows a card asking the fan to confirm an RSVP to a watch party, or to cancel one. Needs the id from find_watch_parties.", inputSchema: obj({ party_id: text("Watch party id"), cancel: { type: "boolean" } }, ["party_id"]) },
  { name: "my_fancircle", description: "The fan's own team, followed teams, circles, RSVPs, saved events and trips, and what's still to book. Set show to put their plans on screen, for example when they ask to check RSVPs.", inputSchema: obj({ show: { type: "boolean" } }) },
  { name: "join_circle", description: "Joins or leaves a circle by id. Do it only when the fan asks.", inputSchema: obj({ circle_id: text("Circle id"), leave: { type: "boolean" } }, ["circle_id"]) },
  { name: "follow_team", description: "Follows or unfollows a team.", inputSchema: obj({ team: TEAM, unfollow: { type: "boolean" } }, ["team"]) },
  { name: "customize_companion", description: "Changes you: your colors to a favorite team (or 'none'), live game updates, flying along to every page, spoken replies.", inputSchema: obj({ favorite_team: text("Full team name, or 'none' for FanCircle red"), game_updates: { type: "boolean" }, fly_with_me: { type: "boolean" }, spoken_replies: { type: "boolean" } }) },
  { name: "move", description: "Makes you move: wink, fly a lap round the screen, or bounce.", inputSchema: obj({ how: { type: "string", enum: ["wink", "fly", "bounce"] } }, ["how"]) },
  { name: "set_city", description: "Changes the city FanCircle shows events for.", inputSchema: obj({ city: CITY }, ["city"]) },
  { name: "open_page", description: "Opens a FanCircle page after your reply. Use when the fan asks to go or see somewhere.", inputSchema: obj({ page: { type: "string", enum: Object.keys(PAGES) }, id: text("For team: the team name. For game: LEAGUE/eventId from get_games. For circle or watch_party: its id.") }, ["page"]) },
  { name: "remember", description: "Keeps something lasting about this fan for next time, on their own device: favorite players, who they watch with, their seats, food they like, traditions. Also the name they go by. One short fact each time, in the third person.", inputSchema: obj({ fact: text("Such as 'Goes to home games with her brother Sam'"), replaces: text("Id of a memory this updates"), name: text("What to call them") }) },
  { name: "forget", description: "Removes one memory by id, their name, or everything. Only when the fan asks.", inputSchema: obj({ id: text("Memory id, 'name' or 'everything'") }, ["id"]) },
];
export const DOING: Record<string, string> = { get_games: "Reading the scores", find_tickets: "Looking for games you can get to", find_watch_parties: "Checking watch parties", find_places: "Finding good spots", plan_trip: "Planning your trip", find_circles: "Finding your people", get_athletes: "Checking athlete events", plan_game_day: "Building your game day", draft_event: "Setting up your event", draft_invite: "Writing your invite", get_game_details: "Looking at the game", get_standings: "Checking the standings", get_injuries: "Checking the injury report", get_news: "Reading the headlines", my_fancircle: "Checking your FanCircle" };

/** The parts of the app the tools may touch. */
export type Hands = {
  services: Services; prefs: CompanionPrefs;
  mine: { joined: string[]; followed: string[]; rsvps: Record<string, string>; events: Reservation[] };
  show: (blocks: Block[]) => void; doing: (label: string) => void;
  setPrefs: (patch: Partial<CompanionPrefs>) => void; move: (how: "wink" | "lap" | "bounce") => void;
  toggleCircle: (id: string) => void; toggleTeam: (id: string) => void; setCity: (city: string) => void; open: (href: string) => void;
};

const str = (v: unknown) => typeof v === "string" ? v.trim().slice(0, 400) : "";
function days(when: string, now: number): Day[] { return /^\d{4}-\d{2}-\d{2}$/.test(when) ? [{ key: when, label: `on ${formatEventDate(when)}` }] : when ? findDays(when, now) : []; }
function teamOf(name: string, s: Services) { if (!name) return null; const team = findTeam(name, s.fan.teams) ?? TEAM_PROFILES.find(t => t.name.toLowerCase() === name.toLowerCase()); if (!team) throw new Error(`FanCircle doesn't have a team called "${name}". Ask the fan which team they mean.`); return team; }
function planOf(input: Record<string, unknown>, s: Services, agent: AgentId): Plan {
  const when = str(input["when"]), chosen = days(when, s.now); if (when && !chosen.length) throw new Error(`"${when}" isn't a day I can read. Use today, tomorrow, this weekend, a weekday or YYYY-MM-DD.`);
  const league = str(input["league"]), guests = Number(input["guests"]);
  return { agents: [agent], invite: false, map: input["map"] === true, topic: { ...NO_TOPIC, team: teamOf(str(input["team"]), s), city: str(input["city"]).split(",")[0] || null, league: (LEAGUE.enum.includes(league) ? league : null) as Plan["topic"]["league"], days: chosen, guests: Number.isFinite(guests) && guests >= 2 ? Math.min(60, Math.round(guests)) : null } };
}
const gameLine = (g: ScoreGame) => ({ id: `${g.league}/${g.eventId}`, game: matchupTitle(g), state: g.state === "in" ? "live" : g.state === "post" ? "final" : "upcoming", ...(g.state === "pre" ? { when: gameTimeET(g.date) } : { score: `${g.home.name} ${g.home.score}, ${g.away.name} ${g.away.score}`, detail: g.detail }), venue: [g.venue, g.city].filter(Boolean).join(", ") });
const placeLine = (v: Venue, here?: { lat: number; lng: number } | null) => ({ name: v.name, type: v.kind, address: v.address, rating: v.rating, reviews: v.ratingCount, price: v.price ?? null, open_now: v.openNow, ...(here && v.location ? { distance: milesLabel(milesBetween(here, v.location)) } : {}) });
/** What the model reads back: the same facts the card shows, and nothing more. */
export function factsOf(blocks: Block[]): unknown[] {
  return blocks.flatMap((b): unknown[] => {
    switch (b.kind) {
      case "games": case "tickets": return b.games.map(gameLine);
      case "schedule": return b.games.map(g => ({ id: `${scheduleLeague(b.team.sourceUrl)}/${g.id}`, opponent: `${g.home ? "vs" : "at"} ${g.opponent}`, ...(g.state === "post" ? { result: g.result } : { when: gameTimeET(g.date) }) }));
      case "parties": return b.parties.map(({ party, event }) => ({ id: party.id, title: party.title, city: event.city, date: formatEventDate(event.date), time: event.time, venue: party.venue, note: "sample listing" }));
      case "venues": return b.venues.map(v => placeLine(v, b.here));
      case "trip": return [{ ...b.trip, date: gameTimeET(b.trip.date), steps: stepsOf(b.trip), hotels: b.hotels.map(v => placeLine(v)), food: b.food.map(v => placeLine(v)) }];
      case "circles": return b.circles.map(c => ({ id: c.id, name: c.name, about: c.category }));
      case "itinerary": return b.stops.map(s => ({ time: s.when, what: s.title, note: s.note }));
      case "athletes": return b.athletes.map(a => ({ name: a.name, sport: a.sport, events: athleteEvents(a).map(e => e.title), note: "design preview, not a live event" }));
      case "host": return [{ card: "event draft", game: b.game ? gameLine(b.game) : "to be chosen", guests: b.guests, city: b.city, status: "not saved: the fan must confirm on the card" }];
      case "invite": return [{ card: "invite draft", text: b.text, status: "not sent: the fan must confirm on the card" }];
      case "standings": return b.groups.map(g => ({ table: g.name, teams: g.rows.map(({ logo: _, ...r }) => r) }));
      case "news": return b.stories.map(n => ({ headline: n.title, summary: n.summary, published: n.at, from: "ESPN" }));
      case "injuries": return b.injuries;
      case "stats": return [b.facts];
      default: return [];
    }
  });
}

const DAY = 86400_000, isDay = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
/** Games by date range, place or opponent. A team is searched across its season; otherwise each day is read in turn, ten at most. */
async function searchGames(input: Record<string, unknown>, h: Hands): Promise<unknown> {
  const s = h.services, team = teamOf(str(input["team"]), s), other = teamOf(str(input["opponent"]), s), city = str(input["city"]).split(",")[0]!.trim().toLowerCase(), today = gameDay(new Date(s.now).toISOString())!, when = str(input["when"]) ? days(str(input["when"]), s.now) : [];
  for (const k of ["from", "to"]) if (str(input[k]) && !isDay(str(input[k]))) throw new Error(`Write ${k} as YYYY-MM-DD.`);
  const from = str(input["from"]) || when[0]?.key || "", to = str(input["to"]) || when[when.length - 1]?.key || "", home = input["home_only"] === true, inside = (day: string | null) => !!day && (!from || day >= from) && (!to || day <= to);
  if (team) {
    const league = scheduleLeague(team.sourceUrl), rivals = TEAM_PROFILES.filter(t => t.league === team.league), is = (t: { name: string }, short: string) => { const a = t.name.toLowerCase(), b = short.toLowerCase(); return a === b || a.endsWith(` ${b}`) || a.startsWith(`${b} `); };
    const place = (g: { home: boolean; opponent: string }) => (g.home ? team : rivals.find(t => is(t, g.opponent)))?.place ?? "";
    const all = (await s.schedule(team)).filter(g => inside(gameDay(g.date)) && (from || to || other || (gameDay(g.date) ?? "") >= today) && (!home || g.home) && (!other || is(other, g.opponent)) && (!city || cityOf(place(g)).toLowerCase() === city)).sort((a, b) => a.date.localeCompare(b.date));
    const list = all.slice(0, 12); if (list.length) h.show([{ kind: "schedule", title: `${callName(team.name)} games`, team, games: list.slice(0, 8) }]);
    return { found: all.length, shown: list.map(g => ({ id: `${league}/${g.id}`, opponent: g.opponent, where: g.home ? "home" : "away", usual_city: place(g), when: gameTimeET(g.date), ...(g.result ? { result: `${team.name} ${g.result}` } : {}) })), ...(all.length ? {} : { summary: "No game on this team's published schedule matches." }) };
  }
  if (other) throw new Error("Name both teams.");
  const start = Date.parse(`${from || today}T12:00:00Z`), span = Math.min(10, Math.max(1, Math.round((Date.parse(`${to || new Date(start + 6 * DAY).toISOString().slice(0, 10)}T12:00:00Z`) - start) / DAY) + 1)), keys = Array.from({ length: span }, (_, i) => new Date(start + i * DAY).toISOString().slice(0, 10)), league = str(input["league"]);
  const found = (await Promise.all(keys.map(k => s.day(k)))).flat().filter((g, i, a) => a.findIndex(x => x.id === g.id) === i && (!league || g.league === league) && (!city || cityOf(g.city ?? "").toLowerCase() === city)).sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
  if (found.length) h.show([{ kind: "games", title: city ? `Games in ${str(input["city"]).split(",")[0]}` : "Games", games: found.slice(0, 8) }]);
  return { searched: `${keys[0]} to ${keys[keys.length - 1]}`, found: found.length, shown: found.slice(0, 20).map(gameLine), ...(found.length ? {} : { summary: "No games match in those days." }) };
}

export async function useTool(name: string, input: Record<string, unknown>, h: Hands): Promise<unknown> {
  const s = h.services; if (DOING[name]) h.doing(DOING[name]);
  const agent = async (id: AgentId, run: (p: Plan, s: Services) => Promise<AgentResult>) => {
    const out = await run(planOf(input, s, id), s), blocks = out.blocks.filter(b => b.kind !== "ideas"); if (blocks.length) h.show(blocks);
    return { summary: out.say, ...(out.ok ? {} : { problem: "This source did not answer" }), shown: factsOf(blocks) };
  };
  switch (name) {
    case "get_games": return ["opponent", "from", "to", "city"].some(k => str(input[k])) || input["home_only"] === true ? searchGames(input, h) : agent("sports", sportsAgent);
    case "get_game_details": {
      const id = str(input["id"]), m = id.match(/^([A-Z0-9]{2,7})\/(\d{1,14})$/); if (!m) throw new Error("Give the game id from get_games, like NBA/4015.");
      const facts = await s.game(m[1] as ScoreLeague, m[2]!); if (!facts) return { summary: "The feed has no details for that game." };
      const block: Block = { kind: "stats", title: facts.title, facts }; if (facts.leaders.length || facts.periods.length) h.show([block]); return { shown: factsOf([block]) };
    }
    case "get_standings": return agent("sports", standingsAgent);
    case "get_injuries": return agent("sports", injuriesAgent);
    case "get_news": return agent("sports", newsAgent);
    case "remember": {
      const name = str(input["name"]), fact = str(input["fact"]), out: Record<string, unknown> = {}; if (!name && !fact) throw new Error("Say what to remember.");
      if (name) out["name"] = callThem(name); if (fact) { const kept = remember(fact, str(input["replaces"])); out["saved"] = kept; h.show([{ kind: "memory", title: "Remembered", id: kept.id, text: kept.text }]); } return out;
    }
    case "forget": { const id = str(input["id"]); if (id === "everything") { forgetAll(); return { status: "everything is forgotten" }; } if (id === "name") { forgetName(); return { status: "name forgotten" }; } const gone = forget(id); if (!gone) throw new Error("No memory has that id."); return { forgot: gone.text }; }
    case "find_tickets": return agent("tickets", ticketAgent);
    case "find_watch_parties": return agent("parties", partyAgent);
    case "find_places": {
      const near = input["near_me"] === true, here = near ? s.here() : null, stay = input["kind"] === "hotel", query = str(input["query"]).slice(0, 80), beside = str(input["beside"]).slice(0, 100), city = str(input["city"]).split(",")[0]!.slice(0, 60) || s.fan.city;
      const name = `${query ? query[0]!.toUpperCase() + query.slice(1) : stay ? "Hotels" : "Places to eat"} ${near ? "near you" : beside ? `by ${beside}` : `in ${city}`}`, looking = `${query || (stay ? "hotels" : "restaurants")} ${near ? "near me" : beside ? `near ${beside}, ${city}` : `in ${city}`}`;
      // Without a place service the fan still gets there: the same search, on Google Maps, opened by their own tap.
      const handoff = () => { h.show([{ kind: "handoff", title: name, text: `This opens Google Maps with “${looking}” in a new tab.`, button: "Search on Google Maps", site: "Google Maps", url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(looking)}` }]); return { problem: "Place search isn't connected on this server, so no places can be listed. A Google Maps button is on screen. Don't name any from memory." }; };
      if (near && !here) { if (!(await s.canPlace().catch(() => false))) return handoff(); h.show([{ kind: "locate", title: name, then: `Find ${query || (stay ? "hotels" : "places to eat")} near me`, instead: `Find ${query || (stay ? "hotels" : "places to eat")} in ${s.fan.city}`, city: s.fan.city }]); return { status: "waiting: the card asks the fan to share their rough area, and searching starts when they tap it. They can also just name a city." }; }
      const found = await s.places({ kind: stay ? "stay" : "food", query, city, beside, near: here }); if (!found.ok) return handoff();
      const venues = rankVenues(found.venues).slice(0, 6).map(r => r.venue); if (!venues.length) return { summary: "Google returned nothing for that. Try a broader search." };
      const block: Block = { kind: "venues", title: name, city, venues, game: null, here, stay }; h.show([block]);
      return { shown: factsOf([block]), note: "Best rated first, from Google. No place has confirmed it's showing a game." };
    }
    case "plan_trip": {
      const id = str(input["game_id"]), m = id.match(/^([A-Z0-9]{2,7})\/(\d{1,14})$/); if (!m) throw new Error("Give the game id from get_games, like NBA/4015.");
      const facts = await s.game(m[1] as ScoreLeague, m[2]!), num = (k: string, lo: number, hi: number) => { const n = Number(input[k]); return input[k] !== undefined && Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.round(n))) : null; };
      if (!facts) throw new Error("The feed has no details for that game."); if (facts.state !== "pre") throw new Error("That game has already started. Find an upcoming one.");
      const trip = planTrip(id, facts, { from: str(input["from_city"]).split(",")[0]!.slice(0, 60) || s.fan.city, nights: num("nights", 0, 10), people: num("people", 1, 20) }); if (!trip) throw new Error("The feed doesn't say when or where that game is yet.");
      const none = { ok: false, venues: [] }, at = { city: cityOf(trip.city), beside: trip.venue, near: null };
      const [hotels, food] = await Promise.all([trip.nights ? s.places({ kind: "stay", query: "", ...at }).catch(() => none) : none, s.places({ kind: "food", query: str(input["food"]).slice(0, 80), ...at }).catch(() => none)]);
      const top = (v: typeof food.venues) => rankVenues(v).slice(0, 3).map(r => r.venue), block: Block = { kind: "trip", title: "Your trip", trip, hotels: top(hotels.venues), food: top(food.venues) }; h.show([block]);
      return { shown: factsOf([block]), note: `Nothing is booked. The fan books each part on the provider's site from the card, then marks it booked.${food.ok ? "" : " Place search isn't connected, so there are links instead of named hotels and restaurants."}` };
    }
    case "find_circles": return agent("community", communityAgent);
    case "plan_game_day": return agent("planner", plannerAgent);
    case "draft_event": return agent("host", hostAgent);
    case "get_athletes": { const who = planFor(str(input["name"]), s.now, []).topic.athlete; if (str(input["name"]) && !who) return { summary: "That athlete isn't in Players Circle yet." }; return agent("athletes", p => athleteAgent({ ...p, topic: { ...p.topic, athlete: who } })); }
    case "draft_invite": { const message = str(input["message"]).slice(0, 240); if (!message) throw new Error("Write the invite text."); const block: Block = { kind: "invite", title: "Invite your group", text: message, path: "/discover" }; h.show([block]); return { shown: factsOf([block]) }; }
    case "rsvp": {
      const party = DISCOVERY_EVENTS.find(e => e.id === str(input["party_id"]) && e.kind === "community"); if (!party) throw new Error("No watch party has that id. Use find_watch_parties first.");
      const cancel = input["cancel"] === true; h.show([{ kind: "confirm", title: cancel ? "Cancel RSVP" : "RSVP", action: cancel ? "unrsvp" : "rsvp", id: party.id, label: cancel ? "Cancel my RSVP" : "I'm going", question: cancel ? `Cancel your RSVP to ${party.title}?` : `RSVP to ${party.title} in ${party.city}, ${formatEventDate(party.date)}? It's a sample event, so this is saved only for this visit.`, yes: cancel ? "Yes, cancel it" : "Yes, I'm in", done: cancel ? "Your RSVP is canceled." : "You're on the list (preview)." }]);
      return { status: "not done: the fan must confirm on the card" };
    }
    case "my_fancircle": if (input["show"] === true) h.show([{ kind: "plans", title: "Your plans" }]); return { trips: savedTrips().map(t => ({ game: t.title, when: gameTimeET(t.date), city: t.city, booked: t.done, still_to_book: stepsOf(t).filter(x => !t.done.includes(x)) })), name: memory().name || null, favorite_team: TEAM_PROFILES.find(t => t.id === h.prefs.teamId)?.name ?? null, city: s.fan.city, following: TEAM_PROFILES.filter(t => h.mine.followed.includes(t.id)).map(t => t.name), circles: s.circles().filter(c => h.mine.joined.includes(c.id)).map(c => ({ id: c.id, name: c.name })), rsvps: Object.entries(h.mine.rsvps).map(([id, status]) => { const e = DISCOVERY_EVENTS.find(x => x.id === id); return { id, event: e?.title ?? id, status, ...(e ? { city: e.city, date: formatEventDate(e.date) } : {}) }; }), saved_events: h.mine.events.map(e => ({ game: e.game, venue: e.venue, guests: e.guests, date: e.date, time: e.time })), settings: { game_updates: h.prefs.updates, fly_with_me: h.prefs.roam, spoken_replies: h.prefs.voice } };
    case "join_circle": { const id = str(input["circle_id"]), circle = s.circles().find(c => c.id === id); if (!circle) throw new Error("No circle has that id. Use find_circles first."); const on = h.mine.joined.includes(id), leave = input["leave"] === true; if (on === leave) h.toggleCircle(id); return { circle: circle.name, status: leave ? "left" : "joined" }; }
    case "follow_team": { const team = teamOf(str(input["team"]), s)!, on = h.mine.followed.includes(team.id), off = input["unfollow"] === true; if (on === off) h.toggleTeam(team.id); return { team: team.name, status: off ? "unfollowed" : `following, and joined ${teamFanCircle(team).name}` }; }
    case "customize_companion": {
      const patch: Partial<CompanionPrefs> = {}, want = str(input["favorite_team"]); if (want) patch.teamId = /^none$/i.test(want) ? null : teamOf(want, s)!.id;
      if (typeof input["game_updates"] === "boolean") patch.updates = input["game_updates"]; if (typeof input["fly_with_me"] === "boolean") patch.roam = input["fly_with_me"]; if (typeof input["spoken_replies"] === "boolean") patch.voice = input["spoken_replies"];
      h.setPrefs(patch); return { status: "done", ...patch, note: patch.teamId ? `You are now in ${callName(TEAM_PROFILES.find(t => t.id === patch.teamId)!.name)} colors.` : undefined };
    }
    case "move": { const how = str(input["how"]); h.move(how === "fly" ? "lap" : how === "bounce" ? "bounce" : "wink"); return { status: "done" }; }
    case "set_city": { const city = str(input["city"]).split(",")[0] ?? ""; if (city.length < 2) throw new Error("Name a city."); h.setCity(city); return { status: `FanCircle now shows ${city}` }; }
    case "open_page": {
      const page = str(input["page"]) as PageName, id = str(input["id"]); if (!(page in PAGES)) throw new Error("That page doesn't exist."); let href: string = PAGES[page];
      if (page === "team") href += teamOf(id, s)?.id ?? ""; else if (page === "game") { if (!/^[A-Z]{2,7}\/\d{1,14}$/.test(id)) throw new Error("Give the game id from get_games, like NBA/4015."); href += id; }
      else if (page === "circle") { if (!s.circles().some(c => c.id === id)) throw new Error("No circle has that id."); href += encodeURIComponent(id); } else if (page === "watch_party") { if (!DISCOVERY_EVENTS.some(e => e.id === id)) throw new Error("No watch party has that id."); href += encodeURIComponent(id); }
      if (href.endsWith("/")) throw new Error("That page needs an id."); h.open(href); return { status: "opens when you finish replying" };
    }
    default: throw new Error("There is no such tool.");
  }
}
