// The companion's built-in mind: understands a fan's request with code alone and carries it out with the same tools a language model
// would use. It needs no key, account or network of its own, so FanCircle AI always answers.
import { cityOf } from "../discoverHome";
import { scheduleLeague } from "../teamSchedule";
import { TEAM_PROFILES, type TeamProfile } from "../teamCatalog";
import { gameTimeET, matchupTitle, seatGeekUrl } from "../tickets";
import { live } from "./companion";
import { findCity, findDays, findGuests, findTeam, LEAGUES, NO_TOPIC, planFor } from "./intent";
import { memory, memoryCommand, remember } from "./memory";
import { callName } from "./names";
import { respond } from "./orchestrator";
import type { Range } from "./when";
import { findRange } from "./when";
import { fixWords } from "./words";
import type { Hands } from "./tools";
import { useTool as runTool } from "./tools";
import type { Topic } from "./types";

type Seen = { id: string; label: string };
/** What the conversation is about, so "the second one", "tickets for that" and "what about Friday" make sense. */
export type Thread = { topic: Topic; range: Range | null; games: Seen[]; parties: Seen[]; asking: string | null; food: string; offer: string; place: { venue: string; city: string } | null };
export const FRESH: Thread = { topic: NO_TOPIC, range: null, games: [], parties: [], asking: null, food: "", offer: "", place: null };
export type Answer = { say: string; next: string[]; mood: "good" | "lost" | "idle"; thread: Thread };

const plain = (text: string) => ` ${text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’']/g, "").replace(/[^a-z0-9&]+/g, " ").trim()} `;
const FOODS = ["deep dish", "pizza", "tacos", "wings", "barbecue", "bbq", "burgers", "burger", "sushi", "ramen", "steakhouse", "steak", "seafood", "vegan", "vegetarian", "halal", "kosher", "gluten free", "italian", "mexican", "chinese", "thai", "indian", "korean", "japanese", "greek", "mediterranean", "soul food", "southern", "cajun", "chicken", "sandwiches", "breakfast", "brunch", "coffee", "ice cream", "dessert", "sports bar", "brewery", "beer", "cocktails", "rooftop", "fine dining", "cheap eats", "family friendly", "kid friendly"];
const foodIn = (t: string) => FOODS.find(f => t.includes(` ${f} `)) ?? "";
const pick = (list: string[], seed: string) => list[[...seed].reduce((n, c) => n + c.charCodeAt(0), 0) % list.length]!;
const NUMBER: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, a: 1, couple: 2 };
const ORDER: [RegExp, number][] = [[/ (first|1st) /, 0], [/ (second|2nd) /, 1], [/ (third|3rd) /, 2], [/ (fourth|4th) /, 3], [/ last one /, -1]];
const PAGES: [RegExp, string, string][] = [[/ (home|feed|home page) /, "home", "Home"], [/ discover /, "discover", "Discover"], [/ (circles|communities) /, "circles", "Circles"], [/ (players circle|player circle|athletes page|players page) /, "players", "Players Circle"], [/ (tickets page|game tickets) /, "tickets", "Game Tickets"], [/ (where to watch|restaurants page|map page) /, "where_to_watch", "Where to Watch"], [/ (my events|calendar) /, "my_events", "My Events"], [/ (deals|coupons) /, "my_deals", "your deals"], [/ (profile|account) /, "profile", "your profile"]];
/** Rules that don't change from season to season. */
const RULES: [RegExp, string][] = [
  [/ offsides? /, "Soccer: you can't be nearer the goal line than both the ball and the second-last defender when the ball is played to you. Hockey: the puck has to cross the blue line before you do. Football: no crossing the line before the snap."],
  [/ icing /, "Icing is hockey's no-cheap-clears rule: shoot the puck from your own half past the far goal line untouched, and the faceoff comes back to your end."],
  [/ power play /, "A power play is when a hockey team has more skaters because the other side is in the penalty box."],
  [/ (hat trick) /, "Three goals by one player in one game. In hockey, the hats come flying."],
  [/ (triple double) /, "Double digits in three stats in one game, usually points, rebounds and assists."],
  [/ (pick and roll|screen and roll) /, "One player blocks a defender to free the ball handler, then rolls to the basket for a pass. Simple, and still hard to stop."],
  [/ (touchdown|field goal|safety|extra point) .*(worth|points|many)| (worth|many points) .*(touchdown|field goal|safety) /, "Touchdown 6, extra point 1, two-point try 2, field goal 3, safety 2."],
  [/ how many players .*(basketball|nba|wnba) | how many players .*court /, "Five a side on the court."], [/ how many players .*(football|nfl) /, "Eleven a side on the field."], [/ how many players .*(hockey|nhl) /, "Six a side: five skaters and a goalie."], [/ how many players .*(soccer|mls) /, "Eleven a side, goalkeeper included."], [/ how many players .*(baseball|mlb) /, "Nine on defense, plus a designated hitter in the lineup."],
  [/ (how long|how many (quarters|periods|innings|halves)) .*(basketball|nba) /, "Four 12-minute quarters in the NBA. Plan on about two and a half hours."], [/ (how long|how many (quarters|periods|innings|halves)) .*(football|nfl) /, "Four 15-minute quarters. Plan on a little over three hours."], [/ (how long|how many (quarters|periods|innings|halves)) .*(hockey|nhl) /, "Three 20-minute periods. Plan on about two and a half hours."], [/ (how long|how many (quarters|periods|innings|halves)) .*(baseball|mlb) /, "Nine innings, no clock. Plan on two and a half to three hours."], [/ (how long|how many (quarters|periods|innings|halves)) .*(soccer|mls) /, "Two 45-minute halves plus stoppage time. About two hours with halftime."],
];
const TALK: [RegExp, (h: Hands) => string, boolean?][] = [
  [/^ (hi|hey|hello|yo|sup|hiya|good (morning|afternoon|evening)|whats up|wassup)( there| buddy| friend| fancircle)? $/, () => `Hey${memory().name ? ` ${memory().name}` : ""}! What are we getting into today?`],
  [/ how are you | how you doing | hows it going | you good /, () => "Game-day good. Always. What are you in the mood for?"],
  [/ (thanks|thank you|thx|appreciate (it|you)) /, () => "Anytime. That's what I'm here for."], [/^ (nice|cool|awesome|perfect|great|love it|sweet|dope|fire|bet|lets go) $/, () => "Love that energy. What's next?"],
  [/ (who are you|what are you|are you (real|human|a (robot|bot)|ai)|your name) /, () => "I'm your FanCircle companion. I live in the app, I know the schedule, and I can get your whole game day sorted."],
  [/ (what can you do|how do you work|what do you do) |^ (help|help me|can you help me) $/, () => "Lots. I find games and tickets, plan whole trips, suggest food, check scores, standings and injuries, track your RSVPs, find your circle and help you host. I always ask before anything leaves the app."],
  [/ (joke|make me laugh|something funny) /, () => pick(["Why did the basketball player bring a suitcase? He kept getting called for traveling.", "Why are goalies so calm? They're used to things coming at them.", "Why did the football coach go to the bank? To get his quarter back."], new Date().toISOString().slice(0, 13))],
  [/ (im|i am|feeling) (bored|sad|down|lonely|stressed) | nothing to do /, () => "I've got you. A game with good people around usually helps. Want me to find a watch party, or something on right now?"],
  [/^ (no|nope|nah|no thanks|never ?mind|not now) $/, () => "No problem. Say the word when you want something else."],
  [/ (bye|goodbye|good night|goodnight|see you|later) $/, () => "Catch you at the next one."], [/ (i love you|youre (the best|cute|awesome|great)|good (job|bot)) /, () => "You're going to make me blush. I'm already red."],
  [/ (you suck|youre (useless|dumb|stupid)|this sucks|not helpful) /, () => "Fair. Give me another shot: name a team, a city or a day, and I'll do better.", true],
  [/ (bet|bets|betting|odds|spread|parlay|gamble) /, () => "I stay out of betting picks. I can show you records, streaks and injuries so you know the matchup, though."],
];

export async function answerLocally(raw: string, h: Hands, before: Thread): Promise<Answer> {
  const s = h.services, favorite = TEAM_PROFILES.find(t => t.id === h.prefs.teamId) ?? TEAM_PROFILES.find(t => t.name === s.fan.teams[0]) ?? null;
  if (/^\s*(yes|yeah|yep|yup|sure|ok(ay)?|do it|sounds good|please|let'?s do it|go ahead)( please)?[\s.!]*$/i.test(raw) && before.offer) return answerLocally(before.offer, h, { ...before, offer: "" });
  let words = fixWords(raw).replace(/\b(my|our) (favou?rite )?team('s)?\b/gi, favorite ? `the ${favorite.name}` : "my team");
  if (before.asking && plain(words).trim().split(" ").length <= 5 && !planFor(words, s.now, []).agents.some(a => a !== "sports" && a !== "parties" && a !== "restaurants")) words = `${before.asking} ${words}`;
  const t = plain(words), has = (re: RegExp) => re.test(t);
  const th: Thread = { ...before, asking: null };
  const end = (say: string, next: string[] = [], mood: Answer["mood"] = "good"): Answer => { th.offer = next[0] ?? ""; return { say, next: [...new Set(next)].slice(0, 3), mood, thread: th }; };
  const quiet: Hands = { ...h, show: () => undefined };
  const tool = (name: string, input: Record<string, unknown>, loud = true) => runTool(name, Object.fromEntries(Object.entries(input).filter(([, v]) => v !== undefined && v !== null && v !== "" && v !== false)), loud ? h : quiet) as Promise<Record<string, any>>; // eslint-disable-line @typescript-eslint/no-explicit-any

  // Who, where and when.
  const page = live.from.split("/"), pageTeam = has(/ (this|that|here|they|them|their) /) && page[1] === "teams" ? TEAM_PROFILES.find(x => x.id === page[2]) ?? null : null;
  const fromCity = (words.match(/\b(?:from|leaving|out of) ([A-Z][\w.]*(?: [A-Z][\w.]*)?)/i)?.[1] ?? "").trim(), origin = fromCity ? findCity(`in ${fromCity}`, null) : null, rest = origin ? words.replace(new RegExp(`\\b(from|leaving|out of) ${origin}`, "i"), " ") : words;
  const anyLeague = LEAGUES.some(([re]) => re.test(t)), theirs = !anyLeague && !findCity(rest, null) && has(/ (the|their|our|my) (next )?(game|score|match) | whats the score | best player | star player /) ? before.topic.team ?? favorite : null;
  const team = findTeam(rest, s.fan.teams) ?? pageTeam ?? theirs, other = team ? findTeam(rest.replace(new RegExp(`(${team.name}|${callName(team.name)})`, "ig"), " ")) : null, rival = other && other.league === team!.league && other.id !== team!.id ? other : null;
  const city = findCity(rest, team), league = LEAGUES.find(([re]) => re.test(t))?.[1] ?? null, spoken = words.replace(/(?<!this |next )\bweekend (trip|getaway|away)\b/gi, "trip"), range = findRange(spoken, s.now), people = findGuests(words);
  const lean = team ?? (league || city ? null : th.topic.team), our = lean ?? favorite;
  const night = t.match(/ (\d+|one|two|three|four|five|a|couple)( of)? nights? /), nights = night ? NUMBER[night[1]!] ?? Number(night[1]) : null;
  th.topic = { ...th.topic, team: team ?? (league ? null : th.topic.team), league: league ?? (team ? null : th.topic.league), city: city ?? (has(/ near me | around me | close to me /) ? null : th.topic.city), guests: people ?? th.topic.guests }; if (range) th.range = range;
  const near = has(/ (near|around|by|close to) me | nearby | my area | around here /), us = our ? callName(our.name) : "", us2 = our ? `the ${us}` : "your team";
  const food = foodIn(t);

  // Something shown a moment ago: "the second one", "that one".
  const at = ORDER.find(([re]) => re.test(t))?.[1], pointing = at !== undefined || has(/ (that|this) (one|game)| it $/), chosen = (list: Seen[]) => list.length ? list[at === undefined ? 0 : at < 0 ? list.length - 1 : at] ?? null : null;
  const pageGame = page[1] === "games" && page[3] ? { id: `${page[2]}/${page[3]}`, label: "this game" } : null, game = pointing ? chosen(th.games) ?? pageGame : null;

  const told = memoryCommand(raw); if (told) return end(told, ["What do you remember about me?", "Plan my game day"]);
  const small = TALK.find(([re]) => re.test(t)); if (small && !team && !city && !league) return end(small[1](h), [favorite ? `When do the ${callName(favorite.name)} play next?` : "What games are on today?", "Plan a trip to a game", "Watch parties near me"], small[2] ? "lost" : "good");
  const rule = RULES.find(([re]) => re.test(t)); if (rule && !team) return end(rule[1], ["What games are on today?", "Plan my game day"]);

  // Changing the companion or the app.
  if (has(/ (i live in|im in|i am in|i moved to|im based in|set my city|change my city|my city is) /) && city && !range) { await tool("set_city", { city }); return end(`Got it, ${city} it is. I'll look there first.`, [`Games in ${city}`, `Watch parties in ${city}`]); }
  if (has(/ (stop|turn off|mute|no more|disable) .*(updates|alerts|notifications|voice|talking|speaking) /)) { const voice = has(/ (voice|talking|speaking) /); await tool("customize_companion", voice ? { spoken_replies: false } : {}, true); if (voice) h.setPrefs({ voice: false }); else h.setPrefs({ updates: false }); return end(voice ? "I'll keep it quiet." : "Game updates are off."); }
  if (has(/ (turn on|enable|send me|give me) .*(updates|alerts|notifications|voice) /)) { const voice = has(/ voice /); h.setPrefs(voice ? { voice: true } : { updates: true }); return end(voice ? "My voice is back on." : `Done. I'll tell you when ${favorite ? `the ${callName(favorite.name)}` : "your team"} score while FanCircle is open.`); }
  if (team && has(/ (color|colors|colour|colours|wear|dress|change (to|into)|go full|switch to|my (favorite )?team is|(big|huge|die ?hard) .*fan|im an? .*fan|i am an? .*fan|root for|cheer for) /)) { h.setPrefs({ teamId: team.id, updates: true }); th.topic.team = team; h.move("bounce"); return end(`${team.name} it is! I've changed into your colors, and I'll tell you when they score while FanCircle is open.`, [`When do the ${callName(team.name)} play next?`, `${callName(team.name)} standings`, `Find ${callName(team.name)} fans`], "idle"); }
  if (team && has(/ (un ?follow|stop following) /)) { await tool("follow_team", { team: team.name, unfollow: true }); return end(`Okay, you're no longer following the ${us}.`); }
  if (team && has(/ follow /)) { await tool("follow_team", { team: team.name }); return end(`You're following the ${us} now, and you're in their circle.`, [`${us} schedule`, `${us} news`]); }
  if (has(/ (join|leave) .*(circle|group|community) /)) { const found = await tool("find_circles", { team: team?.name, city }, has(/ join /) && !team), c = found["shown"]?.[0]; if (team && c) { const leave = has(/ leave /); await tool("join_circle", { circle_id: c.id, leave }); return end(leave ? `You've left ${c.name}.` : `You're in: ${c.name}.`, ["Watch parties near me", `${us} schedule`]); } return end("Here are circles you could join. Tap the ones that feel right.", ["Watch parties near me"]); }
  if (has(/ (open|go to|take me to|bring up|show me|pull up) /)) {
    const to = PAGES.find(([re]) => re.test(t)); if (to && !(to[1] === "circles" && team)) { await tool("open_page", { page: to[1] }); return end(`On it. Opening ${to[2]}.`, [], "idle"); }
    if (team && has(/ page /)) { await tool("open_page", { page: "team", id: team.name }); return end(`Here come the ${us}.`, [], "idle"); }
    if (game && has(/ (open|go to|take me to) /)) { await tool("open_page", { page: "game", id: game.id }); return end("Opening it now.", [], "idle"); }
  }

  // The fan's own plans.
  if (has(/ (rsvps?|rsvpd|my (plans|events|trips?|bookings?|reservations?)|what (do i have|am i (doing|going to)|have i got)|am i going) /) && !has(/ rsvp (to|for|me) | rsvp $/) || has(/^ (check|show|see|cancel) (my )?rsvps? /)) {
    const mine = await tool("my_fancircle", { show: true }), n = (mine["trips"]?.length ?? 0) + (mine["rsvps"]?.length ?? 0) + (mine["saved_events"]?.length ?? 0), left = mine["trips"]?.[0]?.still_to_book as string[] | undefined;
    return end(!n ? "You've got nothing on the books yet. Let's change that." : `You have ${[[mine["rsvps"]?.length, "RSVP"], [mine["trips"]?.length, "trip"], [mine["saved_events"]?.length, "saved event"]].filter(([k]) => k).map(([k, w]) => `${k} ${w}${k === 1 ? "" : "s"}`).join(" and ")}.${left?.length ? ` For the next trip, you still need ${left.map(x => ({ tickets: "tickets", travel: "a way there", stay: "a hotel", food: "a food spot" })[x]).join(", ")}.` : has(/ cancel /) ? " Tap Cancel RSVP on the one you want to drop." : ""}`, n ? ["Watch parties near me", "Plan another trip"] : ["Watch parties near me", "Plan a trip to a game", "Find tickets"]);
  }
  if (has(/ rsvp | sign me up | count me in | save me a spot | im going to that /)) {
    let target = chosen(th.parties); if (!target || team || city) { const found = await tool("find_watch_parties", { team: team?.name, city: city ?? (team ? "" : s.fan.city) }, false); th.parties = (found["shown"] ?? []).map((x: any) => ({ id: x.id, label: x.title })); target = chosen(th.parties); } // eslint-disable-line @typescript-eslint/no-explicit-any
    if (!target) return end("I couldn't find a watch party to RSVP to there. Want to host one?", [`Host a ${us} watch party`, "Watch parties near me"], "lost");
    await tool("rsvp", { party_id: target.id }); return end(`${target.label} looks right. Tap to confirm and you're in.`, ["Check my RSVPs", "Plan the whole day"]);
  }

  // A whole trip.
  const wantsTrip = has(/ (trip|travel|road ?trip|fly|flight|flights|weekend away|get ?away|whole (thing|event|trip|weekend)|everything booked|vacation|get me to|take (me|us|my \w+) (to|and)|treat my \w+) / ) || (nights !== null) || (has(/ (go|going) (see|to) /) && has(/ (hotel|flight|weekend) /)) || (has(/ book /) && has(/ (game|trip|all|everything|it|whole) /) && !has(/ (table|party|restaurant|watch party) /));
  if (wantsTrip) {
    let ids: string[] = game ? [game.id] : [], who = "";
    if (!ids.length) {
      if (!our && !city) { th.asking = "plan a trip"; return end("I'm in! Which team should we go see?", ["Chicago Bulls", "Dallas Cowboys", "Los Angeles Lakers"], "good"); }
      const today = new Date(s.now).toLocaleDateString("en-CA", { timeZone: "America/New_York" }), input = { team: city && !team ? undefined : our?.name, opponent: rival?.name, city: city ?? undefined, league, from: range?.from ?? today, to: range?.to, home_only: has(/ home /) }, found = await tool("get_games", input, false), list = (found["shown"] ?? []) as { id: string; usual_city?: string; result?: string }[], ahead = list.filter(x => !x.result);
      // In the fan's own city first, then a home crowd, then whatever is next.
      const best = [...ahead].sort((a, b) => Number(cityOf(b.usual_city ?? "") === s.fan.city) - Number(cityOf(a.usual_city ?? "") === s.fan.city) || 0); ids = (city || range ? ahead : best).map(x => x.id).slice(0, 4); who = our && !(city && !team) ? us : "";
    }
    for (const id of ids) { try { const out = await tool("plan_trip", { game_id: id, from_city: origin, nights, people, food: food || favoriteFood() }), trip = out["shown"]?.[0]; if (!trip) continue; th.games = [{ id, label: trip.title }]; th.topic.city = cityOf(trip.city); th.place = { venue: trip.venue, city: cityOf(trip.city) }; const side = our && trip.title.includes(our.name) ? us : callName(trip.home); return end(`${trip.title}, ${trip.date.replace(" • ", " at ")}. ${trip.nights ? `I planned ${trip.nights} ${trip.nights === 1 ? "night" : "nights"} in ${cityOf(trip.city)} for ${trip.people}` : `It's in your city, so no hotel needed`}. Save it, then book each part from the card.`, ["Food near the stadium", "Check my plans", `Injuries for the ${side}`]); } catch { /* Started or not placed yet: try the next. */ } }
    return end(`I can't find ${who ? `a ${who} game` : "a game"}${city ? ` in ${city}` : ""}${range ? ` ${range.label}` : ""} to build a trip around. Try another month or city.`, [our ? `${us} schedule` : "What games are on this week?", "Plan a trip next month"], "lost");
  }

  // Food and places to stay.
  if (has(/ (hotels?|place to stay|where to stay|airbnb|motel) /)) return places("hotel", "");
  if (has(/ (restaurants?|eat|food|dinner|lunch|hungry|starving|drinks?|bars?|pubs?|grub|bite|where (to|can (i|we)) watch|places? to watch|somewhere to watch) /) || (food && !has(/ (love|like|hate|prefer|stand) /) && !has(/ host /)) || (th.food && has(/^ (what|how) about /) && (city || food))) return places("food", food || (has(/ watch | bars? | pubs? /) ? "sports bar" : th.food && !has(/ (restaurants?|eat|food) /) ? th.food : favoriteFood()));

  // Something lasting the fan said about themselves.
  if (/^\s*(i|we|my)\b/i.test(raw) && !/\?/.test(raw)) {
    const m = raw.trim().replace(/[.!]+$/, "").match(/^(?:i|we) (?:really |absolutely |always |usually |also )*(love|like|hate|prefer|always|usually|never|sit|watch|go|drink|eat|don'?t like|can'?t stand)\b(.*)$/i), mine = raw.trim().replace(/[.!]+$/, "").match(/^my (favou?rite [\w ]+|brother|sister|wife|husband|partner|son|daughter|kids?|dad|mom|friends?|seats?)( .+)$/i);
    if ((m && m[2]!.trim()) || mine) { try { const kept = remember(raw.trim().replace(/[.!]+$/, "").replace(/^i\b/i, "I")); h.show([{ kind: "memory", title: "Remembered", id: kept.id, text: kept.text }]); return end(/\b(hate|don'?t|can'?t|never)\b/i.test(raw) ? "Noted. I'll steer clear of that." : foodIn(t) ? "Good taste. I'll keep that in mind when we pick a spot." : "I'll remember that.", [foodIn(t) && !/\b(hate|don'?t|can'?t|never)\b/i.test(raw) ? `Find ${foodIn(t)} near me` : "Plan my game day", "What do you remember about me?"]); } catch { /* Memory is off or it's too private: carry on. */ } }
  }

  // Facts about teams and leagues.
  const table = { team: league && !team ? undefined : our?.name, league: league ?? undefined };
  if (has(/ (who (will|do you think|is going to|s?hould) .*win|who wins|predict|prediction|better (team|than)|favou?red|beat|chances?|going to win) /) && !has(/ did | who won | beaten /)) return lean || favorite ? prediction() : ask("who will win", "Which matchup are you thinking about?");
  if (has(/ (standings?|seed|seeding|record|rank(ed|ing)?|first place|last place|playoffs?|playoff picture|leading the|top of the|how good|doing this (season|year)) /)) { if (!table.team && !table.league) return ask("standings", "Which league?", ["NFL", "NBA", "NHL"]); const r = await tool("get_standings", table); return end(r["summary"], table.team ? [`${us} injuries`, `When do ${us2} play next?`] : ["What games are on today?"]); }
  if (has(/ (injur(y|ies|ed)|hurt|whos out|who is out|healthy|sidelined|playing tonight) /) && !(has(/ playing tonight /) && !our)) { if (!our) return ask("injuries", "Which team?"); const r = await tool("get_injuries", { team: our.name }); return end(r["summary"], [`${us} news`, `When do ${us2} play next?`]); }
  if ((has(/ (news|headlines?|rumou?rs?|trades?|traded|latest) /) || ((team || league) && has(/ whats (new|happening|going on) /)))) { if (!table.team && !table.league) return ask("news", "News on which team or league?", ["NFL", "NBA"]); const r = await tool("get_news", table); return end(r["summary"], [`${us || league} standings`, "What games are on today?"]); }
  if (game && has(/ (more|details|about|tell me|stats|who (scored|led|played)|how did|score) /)) return details(game.id);
  if (has(/ (stats?|box score|top scorer|leading scorer|best player|star player|who (scored|led|had)|how did .* (do|play)|how was the .*game|recap|what happened|score of|did .* (win|lose)|who won|final score|last game) /) && our && !range?.multi) {
    const r = await tool("get_games", range && range.from < todayKey() ? { team: our.name, when: range.from } : { team: our.name, opponent: rival?.name }, false), list = (r["shown"] ?? []) as { id: string; state?: string; result?: string }[], hit = list.find(g => g.state === "live") ?? [...list].reverse().find(g => g.result || g.state === "final");
    if (hit) return details(hit.id);
    if (range) { const all = ((await tool("get_games", { team: our.name }, false))["shown"] ?? []) as { id: string; result?: string }[], last = [...all].reverse().find(g => g.result); if (last) { const d = await details(last.id); return { ...d, say: `The ${us} didn't play ${range.label}. Their last one: ${d.say.replace(/^Final: /, "")}` }; } }
    return end(`I don't see a finished ${us} game yet.`, [`${us} schedule`], "lost");
  }

  // Things FanCircle doesn't hold, each with the next best step.
  if (has(/ (what|which) channel | on tv | stream(ing)? | what (is it|network) on /)) return end(`I don't have TV listings yet. ${us2[0]!.toUpperCase()}${us2.slice(1)} game page and your TV guide are your best bet, or I can find you a watch party.`, ["Watch parties near me", "Best sports bar near me", `When do ${us2} play next?`]);
  if (has(/ (weather|rain|snow|cold|forecast) /)) return end("I don't have the forecast. Check your weather app before you head out, and I'll handle the rest of the day.", ["Plan my game day", `Tickets for ${us2}`]);
  if (has(/ (parking|park|drive there|directions|how do i get (to|there)) /)) { const spot = our?.venue ? `${our.venue}, ${our.place}` : city ?? s.fan.city, search = `${has(/ park/) ? "parking near " : ""}${spot}`; h.show([{ kind: "handoff", title: has(/ park/) ? "Parking" : "Directions", text: `This opens Google Maps with “${search}” in a new tab.`, button: has(/ park/) ? "Find parking" : "Get directions", site: "Google Maps", url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(search)}` }]); return end(`I set it up for ${our?.venue ?? spot}. Get there early if you can.`, ["Food near the arena", "Plan my game day"]); }
  if (has(/ (bag|bags|dog|pets?|allowed|bring (in|my)|dress code|gates? open|doors? open|age limit) /) && !team) return end("Every arena sets its own rules on that, so check the venue's own site before you go. I can take care of tickets, food and who you go with.", [`Tickets for ${us2}`, "Plan my game day"]);
  if (!team && !league && has(/ (something|anything|what) (fun )?(to do|should (i|we) do|is there to do|is going on|going on|happening)|something fun|whats going on|whats happening /)) {
    const when = range ?? findRange("this week", s.now)!, g = await tool("get_games", { city: city ?? s.fan.city, from: when.from, to: when.to }), w = await tool("find_watch_parties", { city: city ?? s.fan.city }), n = g["found"] ?? 0, m = w["shown"]?.length ?? 0; th.games = (g["shown"] ?? []).map((x: any) => ({ id: x.id, label: x.game })); th.parties = (w["shown"] ?? []).map((x: any) => ({ id: x.id, label: x.title })); // eslint-disable-line @typescript-eslint/no-explicit-any
    return end(n || m ? `Around ${city ?? s.fan.city} ${when.label}: ${[n && `${n} ${n === 1 ? "game" : "games"}`, m && `${m} watch ${m === 1 ? "party" : "parties"}`].filter(Boolean).join(" and ")}.${n ? " I'd start with the game." : ""}` : `It's quiet around ${city ?? s.fan.city} ${when.label}. You could start something yourself.`, [...(n ? ["Plan a trip for the first one"] : []), ...(m ? ["RSVP to the first one"] : []), "Food near me", "Host a watch party"]);
  }

  // Finding games.
  if (rival || (range && (range.multi || range.far || !findDays(spoken, s.now).length) && !has(/ (watch part|parties|host|circle) /)) || (has(/ (games?|play|playing|schedule|tickets?) /) && (has(/ home games? /) || (city && !has(/ watch part| parties /))))) {
    const input = { team: city && !team && has(/ in | near | at /) ? undefined : league && !team ? undefined : team?.name ?? (city || league || has(/ (games|whats on|any games|anything on) /) ? undefined : our?.name), opponent: rival?.name, city: city && !(team && team.place.startsWith(city)) ? city : undefined, league: team ? undefined : league, from: range?.from, to: range?.to, home_only: has(/ home /) };
    if (input.team || input.city || input.from || input.league) {
      if (!input.from && !input.team) { input.from = todayKey(); }
      const r = await tool("get_games", input), list = (r["shown"] ?? []) as { id: string; opponent?: string; game?: string }[]; th.games = list.map(g => ({ id: g.id, label: g.game ?? g.opponent ?? "" }));
      const n = (r["found"] as number | undefined) ?? list.length, what = input.team ? `${callName(input.team)} ` : league ? `${league} ` : "", where = `${rival ? ` against the ${callName(rival.name)}` : ""}${city ? ` in ${city}` : ""}${range ? ` ${range.label}` : ""}`;
      return n ? end(`${n === 1 ? "One" : `I found ${n}`} ${what}${n === 1 ? "game" : "games"}${where}.${n > 8 ? " Here are the first ones." : ""} ${n === 1 ? "Tap it, or say yes" : "Tap one, or tell me which"} and I'll plan the trip.`, ["Plan a trip for the first one", input.team ? `${what}standings` : "Watch parties near me", "Find tickets"]) : end(`No ${what}games${where}. Want me to look at other dates?`, [our ? `When do ${us2} play next?` : "What games are on today?", "What games are on this weekend?"], "lost");
    }
  }

  // Tickets: this week's games first, then the rest of the season, so there is always a way in.
  if (has(/ (tickets?|seats?) /) && (team || our) && !league && !city && !has(/ (restaurant|party|parties|circle|host|plan) /)) {
    const who = team ?? (has(/ (my|our) /) ? our : null), price = has(/ (how much|price|prices|cost|cheap|cheapest|expensive) /) ? " Prices are on SeatGeek, not in FanCircle." : "";
    if (who) {
      const soon = await tool("find_tickets", { team: who.name }), list = (soon["shown"] ?? []) as { id: string; game: string }[]; th.games = list.map(g => ({ id: g.id, label: g.game }));
      if (list.length) return end(`${soon["summary"]}${price}`, ["Plan a trip for the first one", `Injuries for the ${callName(who.name)}`, "Write an invite"]);
      const ahead = await tool("get_games", { team: who.name, from: todayKey() }), next = (await s.schedule(who).catch(() => [])).filter(g => g.state === "pre" && Date.parse(g.date) > s.now).sort((a, b) => a.date.localeCompare(b.date))[0]; th.games = ((ahead["shown"] ?? []) as { id: string; opponent: string }[]).map(g => ({ id: g.id, label: g.opponent }));
      if (next) { const url = seatGeekUrl(next.home ? who.name : next.opponent, next.home ? next.opponent : who.name); h.show([{ kind: "handoff", title: "Tickets", text: "This opens SeatGeek in a new tab. You choose seats and pay there. Nothing is bought here.", button: "Get tickets", site: "SeatGeek", url }]); return end(`Nothing this week, but the ${callName(who.name)} are ${next.home ? "home to" : "away at"} ${next.opponent} on ${gameTimeET(next.date).replace(" • ", " at ")}.${price}`, ["Plan a trip for the first one", `${callName(who.name)} standings`]); }
      return end(`The ${callName(who.name)} have no games on the published schedule right now, so there are no tickets to find yet.`, [`${callName(who.name)} news`, "What games are on this week?"], "lost");
    }
  }
  // A place on its own: show what's on there.
  if (city && !team && t.replace(plain(city), " ").replace(/ (in|the|at|near|to) /g, " ").trim() === "") { const r = await tool("get_games", { city, from: todayKey() }), n = r["found"] ?? 0; th.games = (r["shown"] ?? []).map((x: any) => ({ id: x.id, label: x.game })); return end(n ? `${n} ${n === 1 ? "game" : "games"} in ${city} this week.` : `No games in ${city} this week. I can still find you food or people there.`, [...(n ? ["Plan a trip for the first one"] : []), `Food in ${city}`, `Watch parties in ${city}`]); } // eslint-disable-line @typescript-eslint/no-explicit-any

  // Everything else goes to the specialists: planner, tickets, parties, circles, hosting, athletes, scores.
  const reply = await respond(words, { ...th.topic, days: th.topic.days }, s, agents => h.doing(agents.length ? DOES[agents[0]!] ?? "Looking" : "Thinking"));
  // Nothing on that day: look ahead instead of stopping there.
  if (reply.agents[0] === "sports" && !team && !reply.blocks.some(b => b.kind === "games")) { const r = await tool("get_games", { league, from: todayKey(), city: near ? s.fan.city : undefined }), n = r["found"] ?? 0; if (n) { th.games = (r["shown"] ?? []).map((x: any) => ({ id: x.id, label: x.game })); return end(`Nothing ${range ? range.label : "on right now"}. Here's what's coming up${near ? ` in ${s.fan.city}` : ""}.`, ["Plan a trip for the first one", "Find tickets", "Watch parties near me"]); } } // eslint-disable-line @typescript-eslint/no-explicit-any
  if (reply.agents.length || reply.blocks.some(b => b.kind === "invite")) {
    h.show(reply.blocks.filter(b => b.kind !== "ideas")); th.topic = reply.topic;
    const shownGames = reply.blocks.flatMap(b => b.kind === "games" || b.kind === "tickets" ? b.games.map(g => ({ id: `${g.league}/${g.eventId}`, label: matchupTitle(g) })) : b.kind === "schedule" ? b.games.filter(g => g.state === "pre").map(g => ({ id: `${scheduleLeague(b.team.sourceUrl)}/${g.id}`, label: g.opponent })) : []); if (shownGames.length) th.games = shownGames;
    const parties = reply.blocks.flatMap(b => b.kind === "parties" ? b.parties.map(x => ({ id: x.party.id, label: x.party.title })) : []); if (parties.length) th.parties = parties;
    return end(reply.say, [...(parties.length ? ["RSVP to the first one"] : shownGames.length ? ["Plan a trip for the first one"] : []), ...reply.blocks.flatMap(b => b.kind === "ideas" ? b.ideas : [])], reply.ok ? "good" : "lost");
  }
  if (team || city) return end(team ? `The ${callName(team.name)}, good choice. What do you want to know?` : `${city}! What are you after there?`, team ? [`When do the ${callName(team.name)} play next?`, `${callName(team.name)} tickets`, `Plan a trip to see the ${callName(team.name)}`] : [`Games in ${city}`, `Food in ${city}`, `Watch parties in ${city}`]);
  return end("I'm not sure I got that one. I'm at my best with games, tickets, trips, food, scores and finding your people. Try one of these, or say it another way.", [favorite ? `When do the ${callName(favorite.name)} play next?` : "What games are on today?", "Plan a trip to a game", "Food near me"], "lost");

  function todayKey() { return new Date(s.now).toLocaleDateString("en-CA", { timeZone: "America/New_York" }); }
  function ask(about: string, question: string, options?: string[]): Answer { th.asking = about; return end(question, options ?? (s.fan.teams.length ? s.fan.teams.slice(0, 3).map(callName) : ["Bulls", "Cowboys", "Lakers"])); }
  function favoriteFood() { const m = memory(); return m.on ? m.facts.map(f => /\b(hate|dislike|don'?t like|never)\b/i.test(f.text) ? "" : foodIn(plain(f.text))).find(Boolean) ?? "" : ""; }
  async function places(kind: "food" | "hotel", query: string): Promise<Answer> {
    const arena = has(/ (stadium|arena|ballpark|venue|the game) /) ? (!team && th.place) || (our ? { venue: our.venue ?? "", city: cityOf(our.place) } : null) : null, where = city ?? (arena ? arena.city : near ? null : th.topic.city), r = await tool("find_places", { kind, query, near_me: near && !where, city: where ?? undefined, beside: arena?.venue }), top = (r["shown"] ?? []) as { name: string; rating: number | null; distance?: string }[]; th.food = query; if (where) th.topic.city = where;
    const again = kind === "hotel" ? ["Food nearby", "Check my plans"] : [`Find ${pick(["pizza", "wings", "tacos", "bbq"].filter(f => f !== query), t)} instead`, "Watch parties near me"], from = !food && query && query === favoriteFood() ? `I remembered you like ${query}. ` : "";
    if (r["status"]) return end("Want places near you? Share your rough area and I'll look, or just name a city.", [`Food in ${s.fan.city}`]);
    if (r["problem"]) return end(`${from}I can't list ${kind === "hotel" ? "hotels" : "restaurants"} inside FanCircle yet, so I set up the search for you on Google Maps.`, again);
    return top.length ? end(`${from}I'd go with ${top[0]!.name}${top[0]!.rating ? `, rated ${top[0]!.rating.toFixed(1)}` : ""}${top[0]!.distance ? ` and ${top[0]!.distance} away` : ""}.${top.length > 1 ? " A few more good ones below." : ""}${has(/ (reserve|reservation|book) /) ? " I can't hold a table from here, so call or book on its page." : ""}`, again) : end("I didn't find any there. Try a different kind of food or a bigger city.", again, "lost");
  }
  async function details(id: string): Promise<Answer> {
    const g = (await tool("get_game_details", { id }))["shown"]?.[0]; th.games = [{ id, label: g?.title ?? "" }]; if (!g) return end("The feed has no details on that game yet.", [], "lost");
    const best = g.leaders?.[0]; return end(g.state === "pre" ? `${g.title} hasn't started yet.` : `${g.state === "in" ? "Right now" : "Final"}: ${g.score}.${best ? ` ${best.player} led the way with ${best.line} ${best.what.toLowerCase()}.` : ""}${g.homeWin !== undefined ? ` The feed gives the ${callName(g.home)} a ${Math.round(g.homeWin)}% chance.` : ""}`, [`${us || callName(g.home)} standings`, `When do the ${us || callName(g.home)} play next?`]);
  }
  async function prediction(): Promise<Answer> {
    const one = our!, lg = scheduleLeague(one.sourceUrl); let two: TeamProfile | null = rival, home: boolean | null = null;
    const coming = (await s.schedule(one).catch(() => [])).filter(g => g.state !== "post" && Date.parse(g.date) > s.now - 4 * 3600_000).sort((a, b) => a.date.localeCompare(b.date)), next = two ? coming.find(g => two!.name.toLowerCase().endsWith(g.opponent.toLowerCase())) : coming[0]; if (next) { home = next.home; two ??= TEAM_PROFILES.find(x => x.league === one.league && x.name.toLowerCase().endsWith(next.opponent.toLowerCase())) ?? null; }
    const rows = lg ? (await s.standings(lg).catch(() => [])).flatMap(g => g.rows) : [], a = rows.find(r => r.team === one.name), b = two && rows.find(r => r.team === two!.name); if (!two || !a || !b) return end(`I don't have enough on the ${us}'s next matchup to pick a side yet.`, [`${us} schedule`, `${us} standings`], "lost");
    const rate = (r: string) => { const [w = 0, l = 0, x = 0] = (r.split(",")[0] ?? "").split("-").map(Number); return (w + x / 2) / Math.max(1, w + l + x); }, edge = rate(a.record) - rate(b.record) + (home === null ? 0 : home ? .06 : -.06), win = edge >= 0 ? [a, b] : [b, a];
    return end(`I lean ${callName(win[0]!.team)}: ${win[0]!.record.split(",")[0]} against ${win[1]!.record.split(",")[0]}${home === null ? "" : `, with ${home ? callName(one.name) : callName(two.name)} at home`}. ${Math.abs(edge) < .08 ? "It's close, so I wouldn't be shocked either way." : "That's just my read, not a promise."}`, [`${us} injuries`, `Tickets for ${us2}`]);
  }
}
const DOES: Record<string, string> = { planner: "Building your game day", tickets: "Looking for games you can get to", community: "Finding your people", parties: "Checking watch parties", restaurants: "Looking up places to watch", host: "Setting up your event", sports: "Reading the scores", athletes: "Checking athlete events" };
