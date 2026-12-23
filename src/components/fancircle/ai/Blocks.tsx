import { lazy, Suspense, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, Check, MapPin, Minus, Plus, Send, Star, Ticket, UserPlus } from "lucide-react";
import { feel, live, move } from "@/lib/fancircle/ai/companion";
import { forget, useMemory } from "@/lib/fancircle/ai/memory";
import { callName } from "@/lib/fancircle/ai/names";
import { bookingUrl, dropTrip, isAway, markBooked, saveTrip, stepsOf, useTrips, type Trip, type TripStep } from "@/lib/fancircle/ai/trips";
import { agreeNearMe, locationProblem, turnOnLocation } from "@/lib/fancircle/fanLocation";
import { DISCOVERY_EVENTS } from "@/lib/fancircle/eventDiscovery";
import { reservationWhen } from "@/lib/fancircle/reservations";
import { milesBetween, milesLabel, type Venue } from "@/lib/fancircle/whereToWatch";
import type { Block } from "@/lib/fancircle/ai/types";
import { formatEventDate } from "@/lib/fancircle/eventDiscovery";
import { athleteEvents } from "@/lib/fancircle/playersCircleAthletes";
import { gameDay } from "@/lib/fancircle/reservations";
import type { ScoreGame, ScoreSide } from "@/lib/fancircle/scores";
import { scheduleLeague } from "@/lib/fancircle/teamSchedule";
import { gameTimeET, matchupTitle, seatGeekUrl } from "@/lib/fancircle/tickets";
import { compactCount, gameKey } from "@/lib/fancircle/whereToWatch";
import { ExclusiveEventLink } from "../ExclusiveAccess";
import { useFanCirclePreview } from "../PreviewContext";

const EventDiscoveryMap = lazy(() => import("../EventDiscoveryMap").then(m => ({ default: m.EventDiscoveryMap })));

/** A result leaves the companion as a small glass bubble, travels to its place and opens into a card. */
function Emerge({ index, children, className = "" }: { index: number; children: ReactNode; className?: string }) {
  const calm = useReducedMotion(), ref = useRef<HTMLDivElement>(null); const [from, setFrom] = useState<{ x: number; y: number } | null>(null);
  useLayoutEffect(() => { const el = ref.current, host = el?.closest(".fc-app"); if (!el || !host) return; const a = el.getBoundingClientRect(), b = host.getBoundingClientRect(); setFrom({ x: Math.max(-300, Math.min(300, b.left + live.at.x - (a.left + a.width / 2))), y: Math.max(-620, Math.min(620, b.top + live.at.y - (a.top + a.height / 2))) }); }, []);
  const delay = Math.min(index, 6) * .11;
  return <div ref={ref} className={`fc-ai-slot ${className}`}>
    {from && !calm && <motion.span className="fc-ai-drop" aria-hidden="true" initial={{ x: from.x, y: from.y, scale: .2, opacity: 0 }} animate={{ x: 0, y: 0, scale: [.2, 1, 1.5], opacity: [0, 1, 0] }} transition={{ delay, duration: .62, ease: [.3, .7, .2, 1], times: [0, .72, 1] }} />}
    <motion.div className="fc-ai-card" initial={calm ? { opacity: 0 } : { opacity: 0, scale: .3, borderRadius: 120 }} animate={{ opacity: 1, scale: 1, borderRadius: 24 }} transition={calm ? { duration: .15 } : { delay: delay + .36, type: "spring", stiffness: 260, damping: 22, opacity: { delay: delay + .36, duration: .18 } }}>{children}</motion.div>
  </div>;
}

/** Anything with a consequence takes two taps: the first says exactly what will happen, the second does it. */
export function Confirm({ label, icon, question, yes, done, onYes }: { label: string; icon?: ReactNode; question: string; yes: string; done: string; onYes: () => void | Promise<void | boolean> }) {
  const [step, setStep] = useState<"start" | "ask" | "busy" | "done">("start");
  if (step === "done") return <p className="fc-ai-done" role="status"><Check aria-hidden="true" />{done}</p>;
  if (step === "start") return <button type="button" className="fc-ai-act" onClick={() => setStep("ask")}>{icon}{label}</button>;
  const go = async () => { setStep("busy"); try { const ok = await onYes(); if (ok === false) { setStep("start"); return; } setStep("done"); feel("success", 1900); } catch { setStep("start"); feel("error", 2200); } };
  return <div className="fc-ai-ask" role="group" aria-label={label}><p>{question}</p><div><button type="button" autoFocus className="fc-ai-act" disabled={step === "busy"} onClick={() => { void go(); }}>{yes}</button><button type="button" className="fc-ai-quiet" disabled={step === "busy"} onClick={() => setStep("start")}>Not now</button></div></div>;
}

const Mark = ({ side }: { side: ScoreSide }) => side.logo ? <img src={side.logo} alt="" loading="lazy" /> : <i aria-hidden="true">{side.abbr}</i>;
function GameRow({ game }: { game: ScoreGame }) {
  const on = game.state === "in", over = game.state === "post";
  return <Link to="/games/$league/$id" params={{ league: game.league, id: game.eventId }} className="fc-ai-game">
    <span className="fc-ai-side"><Mark side={game.away} /><b>{game.away.abbr}</b>{(on || over) && <strong>{game.away.score}</strong>}</span>
    <span className="fc-ai-mid" data-live={on || undefined}>{on ? <><em>Live</em>{game.detail}</> : over ? game.detail || "Final" : gameTimeET(game.date)}</span>
    <span className="fc-ai-side is-home">{(on || over) && <strong>{game.home.score}</strong>}<b>{game.home.abbr}</b><Mark side={game.home} /></span>
  </Link>;
}
function TicketCard({ game }: { game: ScoreGame }) {
  return <div className="fc-ai-ticket"><div className="fc-ai-vs"><Mark side={game.home} /><Mark side={game.away} /></div><div><strong>{matchupTitle(game)}</strong><small>{gameTimeET(game.date)}</small>{game.venue && <small>{game.venue}{game.city ? ` · ${game.city}` : ""}</small>}</div>
    <Confirm icon={<Ticket aria-hidden="true" />} label="Get tickets" question="This opens SeatGeek in a new tab. You choose seats and pay there. Nothing is bought here." yes="Open SeatGeek" done="SeatGeek is open in a new tab." onYes={() => { window.open(seatGeekUrl(game.home.name, game.away.name), "_blank", "noopener,noreferrer"); }} /></div>;
}
function Invite({ text, path }: { text: string; path: string }) {
  const [words, setWords] = useState(text);
  const share = async () => {
    const url = `${window.location.origin}${path}`;
    if (navigator.share) { try { await navigator.share({ title: "FanCircle", text: words, url }); return true; } catch (e) { if (e instanceof DOMException && e.name === "AbortError") return false; } }
    await navigator.clipboard.writeText(`${words} ${url}`); return true;
  };
  return <div className="fc-ai-invite"><label><span>Your message</span><textarea rows={2} maxLength={240} value={words} onChange={e => setWords(e.target.value)} /></label>
    <Confirm icon={<Send aria-hidden="true" />} label="Share invite" question="Ready to share this message and a FanCircle link? You'll pick who gets it." yes="Yes, share it" done="Your invite is ready to go. If no share sheet opened, it's copied." onYes={share} /></div>;
}
function Host({ game, guests: first, city }: { game: ScoreGame | null; guests: number; city: string }) {
  const p = useFanCirclePreview(); const [guests, setGuests] = useState(first);
  return <div className="fc-ai-host"><dl><div><dt>Game</dt><dd>{game ? <>{matchupTitle(game)}<small>{gameTimeET(game.date)}</small></> : "Choose later"}</dd></div><div><dt>City</dt><dd>{city}</dd></div><div><dt>Guests</dt><dd className="fc-ai-count"><button type="button" aria-label="Fewer guests" disabled={guests <= 2} onClick={() => setGuests(g => Math.max(2, g - 1))}><Minus /></button><output aria-live="polite">{guests}</output><button type="button" aria-label="More guests" disabled={guests >= 60} onClick={() => setGuests(g => Math.min(60, g + 1))}><Plus /></button></dd></div></dl>
    <Confirm label="Save this event" question={`Save a preview watch party for ${guests}? It replaces any party you've already saved. No venue is contacted and nothing is charged.`} yes="Save it" done="Saved to My Events as a preview." onYes={() => { p.saveReservation({ id: "party", mode: "party", venue: "Venue to be chosen", mapsUrl: null, game: game ? matchupTitle(game) : null, guests, date: gameDay(game?.date), time: game ? gameTimeET(game.date).split(" • ")[1] ?? null : null, eventId: null }); }} />
    <Link to="/watch-parties/new" search={game ? { game: gameKey(game) } : {}} className="fc-ai-more">Choose a venue<ArrowUpRight aria-hidden="true" /></Link></div>;
}
function Rsvp({ block }: { block: Extract<Block, { kind: "confirm" }> }) {
  const p = useFanCirclePreview();
  return <Confirm label={block.label} question={block.question} yes={block.yes} done={block.done} onYes={() => { p.setEventRsvp(block.id, block.action === "rsvp" ? "going" : "none"); }} />;
}
function Map({ events }: { events: Extract<Block, { kind: "map" }>["events"] }) {
  const [id, setId] = useState<string | null>(null), chosen = events.find(e => e.id === id);
  return <><div className="fc-ai-map"><Suspense fallback={null}><EventDiscoveryMap events={events} selectedId={id} onSelect={setId} /></Suspense></div>{chosen && <Link to="/watch-parties/$id" params={{ id: chosen.id }} className="fc-ai-row"><img src={chosen.image} alt="" /><span><strong>{chosen.title}</strong><small>{chosen.city} · {formatEventDate(chosen.date)}</small></span><ArrowUpRight aria-hidden="true" /></Link>}</>;
}
function JoinCircle({ id, name }: { id: string; name: string }) {
  const p = useFanCirclePreview(), on = p.joined.includes(id);
  return <button type="button" className="fc-ai-chip" aria-pressed={on} aria-label={`${on ? "Leave" : "Join"} ${name}`} onClick={() => { p.toggleJoin(id); if (!on) { feel("excited", 1600); } }}>{on ? <Check aria-hidden="true" /> : <UserPlus aria-hidden="true" />}{on ? "Joined" : "Join"}</button>;
}

/** One conference around the fan's team, or the top of every group. */
function Standings({ block }: { block: Extract<Block, { kind: "standings" }> }) {
  const [all, setAll] = useState(false), long = block.groups.some(g => g.rows.length > 5);
  return <div className="fc-ai-stack">{block.groups.slice(0, all ? undefined : 2).map(g => { const at = g.rows.findIndex(r => r.team === block.mark), from = all || at < 0 ? 0 : Math.max(0, Math.min(at - 2, g.rows.length - 5)); return <table key={g.name} className="fc-ai-table"><caption>{g.name}</caption><thead><tr><th scope="col"><span className="sr-only">Place</span></th><th scope="col">Team</th><th scope="col">Record</th><th scope="col">Streak</th></tr></thead><tbody>{g.rows.slice(from, all ? undefined : from + 5).map(r => <tr key={r.team} data-mine={r.team === block.mark || undefined}><td>{r.place}</td><th scope="row">{r.logo && <img src={r.logo} alt="" loading="lazy" />}<span>{callName(r.team)}</span></th><td>{r.record.split(",")[0]}</td><td>{r.streak ?? "–"}</td></tr>)}</tbody></table>; })}
    {(long || block.groups.length > 2) && <button type="button" className="fc-ai-quiet" aria-expanded={all} onClick={() => setAll(v => !v)}>{all ? "Show less" : "Show all"}</button>}</div>;
}
function Remembered({ id, text }: { id: string; text: string }) {
  const kept = useMemory().facts.some(f => f.id === id);
  return <div className="fc-ai-kept"><p>{kept ? text : "Forgotten."}</p>{kept && <button type="button" className="fc-ai-quiet" onClick={() => { forget(id); }}>Forget it</button>}</div>;
}
const dayOf = (iso: string) => Number.isNaN(Date.parse(iso)) ? "" : new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/New_York" });

/** A real place from Google: food opens its FanCircle page, a hotel opens Google Maps. */
function Place({ v, here, stay }: { v: Venue; here: { lat: number; lng: number } | null; stay: boolean }) {
  const inside = <>{v.photo ? <img src={v.photo} alt="" loading="lazy" /> : <i className="fc-ai-pin" aria-hidden="true"><MapPin /></i>}<span><strong>{v.name}</strong><small>{v.rating !== null && <><Star aria-hidden="true" />{v.rating.toFixed(1)}{v.ratingCount ? ` (${compactCount(v.ratingCount)})` : ""}</>}{[v.price, v.kind, here && v.location ? milesLabel(milesBetween(here, v.location)) : null].filter(Boolean).map(x => ` · ${x}`).join("")}</small><small>{v.address}{!stay && v.openNow !== null && ` · ${v.openNow ? "Open now" : "Closed now"}`}</small></span><ArrowUpRight aria-hidden="true" /></>;
  return stay ? <a href={v.mapsUrl ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${v.name} ${v.address}`)}`} target="_blank" rel="noopener noreferrer" className="fc-ai-row">{inside}</a> : <Link to="/where-to-watch/$placeId" params={{ placeId: v.id }} className="fc-ai-row">{inside}</Link>;
}
/** Google asks for its name, and each photographer's, beside what it supplies. */
function Credit({ venues }: { venues: Venue[] }) { const by = [...new Set(venues.flatMap(v => v.photo && v.photoCredit ? [v.photoCredit] : []))]; return venues.length ? <p className="fc-ai-fine">Places and ratings from Google Maps.{by.length > 0 && ` Photos: ${by.join(", ")}.`}</p> : null; }
const STEP: Record<TripStep, { name: string; button: string }> = { tickets: { name: "Tickets", button: "Get tickets" }, travel: { name: "Getting there", button: "See options" }, stay: { name: "Hotel", button: "See hotels" }, food: { name: "Food", button: "Find food" } };
const days = (a: string, b: string) => a === b ? formatEventDate(a) : `${formatEventDate(a)} to ${formatEventDate(b)}`;
function TripCard({ trip, hotels, food }: { trip: Trip; hotels: Venue[]; food: Venue[] }) {
  const saved = useTrips().find(t => t.id === trip.id), t = saved ?? trip, away = isAway(t);
  const note: Record<TripStep, string> = { tickets: `${t.people} ${t.people === 1 ? "person" : "people"}${t.venue ? ` · ${t.venue}` : ""}`, travel: away ? `${t.from} to ${t.city} · ${days(t.checkIn, t.checkOut)}` : `Directions to ${t.venue || t.city}`, stay: `${t.nights} ${t.nights === 1 ? "night" : "nights"} · ${days(t.checkIn, t.checkOut)}`, food: `Near ${t.venue || t.city}` };
  return <div className="fc-ai-stack"><p className="fc-ai-score">{t.title}<small>{gameTimeET(t.date)} · {t.city}</small></p>
    <ol className="fc-ai-trip">{stepsOf(t).map(step => { const to = bookingUrl(t, step), done = t.done.includes(step); return <li key={step} data-done={done || undefined}><div><strong>{STEP[step].name}</strong><small>{done ? "Marked booked" : note[step]}</small></div>
      {(step === "stay" ? hotels : step === "food" ? food : []).map(v => <Place key={v.id} v={v} here={null} stay={step === "stay"} />)}
      {!done && <Confirm label={STEP[step].button} question={`This opens ${to.site} in a new tab. You choose and pay there, and nothing is booked here.`} yes={`Open ${to.site}`} done={`${to.site} is open in a new tab.`} onYes={() => { window.open(to.url, "_blank", "noopener,noreferrer"); }} />}
      {saved && <button type="button" className="fc-ai-quiet" aria-pressed={done} onClick={() => markBooked(t.id, step)}>{done ? "Not booked after all" : "I booked this"}</button>}</li>; })}</ol><Credit venues={[...hotels, ...food]} />
    {saved ? <button type="button" className="fc-ai-quiet" onClick={() => dropTrip(t.id)}>Remove from my plans</button> : <button type="button" className="fc-ai-act" onClick={() => { saveTrip(trip); feel("success", 1600); }}><Check aria-hidden="true" />Save this trip</button>}
  </div>;
}
/** Always the fan's current plans, so a change made on another card shows here too. */
function Plans() {
  const p = useFanCirclePreview(), trips = useTrips(), rsvps = Object.entries(p.eventRsvps).flatMap(([id, status]) => { const e = DISCOVERY_EVENTS.find(x => x.id === id); return e ? [{ e, status }] : []; });
  if (!trips.length && !rsvps.length && !p.reservations.length) return <p className="fc-ai-fine">Nothing on your calendar yet.</p>;
  return <div className="fc-ai-stack"><ul className="fc-ai-trip">
    {trips.map(t => { const left = stepsOf(t).filter(x => !t.done.includes(x)); return <li key={t.id}><Link to="/games/$league/$id" params={{ league: t.id.split("/")[0]!, id: t.id.split("/")[1]! }}><strong>{t.title}</strong><small>{gameTimeET(t.date)} · {t.city}</small><small>{left.length ? `Still to book: ${left.map(x => STEP[x].name.toLowerCase()).join(", ")}` : "Everything is marked booked"}</small></Link></li>; })}
    {rsvps.map(({ e, status }) => <li key={e.id}><Link to="/watch-parties/$id" params={{ id: e.id }}><strong>{e.title}</strong><small>{e.city} · {formatEventDate(e.date)} · {status === "going" ? "You're going" : "On the waitlist"}</small></Link><Confirm label="Cancel RSVP" question={`Cancel your RSVP to ${e.title}?`} yes="Yes, cancel it" done="Your RSVP is canceled." onYes={() => { p.setEventRsvp(e.id, "none"); }} /></li>)}
    {p.reservations.map(r => <li key={r.id}><strong>{r.game ?? r.venue}</strong><small>{r.venue} · {reservationWhen(r)} · {r.guests} guests</small></li>)}
  </ul><Link to="/my-events" className="fc-ai-more">Open My Events<ArrowUpRight aria-hidden="true" /></Link></div>;
}
function Locate({ block: { then, instead, city }, onAsk }: { block: Extract<Block, { kind: "locate" }>; onAsk: (text: string) => void }) {
  const [busy, setBusy] = useState(false), [problem, setProblem] = useState("");
  const go = async () => { setBusy(true); const got = await turnOnLocation(); setBusy(false); if (!got.ok) { setProblem(locationProblem(got.reason)); return; } agreeNearMe(); onAsk(then); };
  return <div className="fc-ai-ask"><p>Your rough area, to about a mile, goes to Google to find places near you. It isn’t shown to other fans.</p><button type="button" className="fc-ai-act" disabled={busy} onClick={() => { void go(); }}><MapPin aria-hidden="true" />{busy ? "Finding you…" : "Use my location"}</button>{problem && <p role="alert">{problem}</p>}<button type="button" className="fc-ai-quiet" onClick={() => onAsk(instead)}>Look in {city} instead</button></div>;
}

function Body({ block, onAsk }: { block: Block; onAsk: (text: string) => void }) {
  switch (block.kind) {
    case "games": return <div className="fc-ai-list">{block.games.map(g => <GameRow key={g.id} game={g} />)}</div>;
    case "schedule": { const league = scheduleLeague(block.team.sourceUrl); return <ol className="fc-ai-list">{block.games.map(g => { const row = <><span className="fc-ai-when">{g.state === "post" ? <b data-win={g.result?.startsWith("W") || undefined}>{g.result}</b> : gameTimeET(g.date)}</span><span>{g.home ? "vs" : "at"} {g.opponent}</span>{g.opponentLogo && <img src={g.opponentLogo} alt="" loading="lazy" />}</>; return <li key={g.id}>{league ? <Link className="fc-ai-sched" to="/games/$league/$id" params={{ league, id: g.id }}>{row}</Link> : <div className="fc-ai-sched">{row}</div>}</li>; })}</ol>; }
    case "tickets": return <div className="fc-ai-stack">{block.games.map(g => <TicketCard key={g.id} game={g} />)}<p className="fc-ai-fine">Game times are from the live scores feed. Prices and seats are on SeatGeek.</p></div>;
    case "venues": return <div className="fc-ai-stack">{block.venues.map(v => <Place key={v.id} v={v} here={block.here ?? null} stay={!!block.stay} />)}<Credit venues={block.venues} />{!block.stay && <Link to="/where-to-watch" search={{ view: "map", ...(block.game ? { game: block.game } : {}) }} className="fc-ai-more">See them on a map<ArrowUpRight aria-hidden="true" /></Link>}</div>;
    case "map": return <Map events={block.events} />;
    case "parties": return <div className="fc-ai-rail">{block.parties.map(({ party, event }) => <Link key={party.id} to="/watch-parties/$id" params={{ id: party.id }} className="fc-ai-party"><img src={party.image} alt="" loading="lazy" /><span><em>Sample event</em><strong>{party.title}</strong><small>{event.city} · {formatEventDate(event.date)}{event.time ? `, ${event.time}` : ""}</small></span></Link>)}</div>;
    case "circles": return <div className="fc-ai-stack">{block.circles.map(c => <div key={c.id} className="fc-ai-row"><img src={c.image} alt="" loading="lazy" /><Link to="/circles/$id" params={{ id: c.id }}><strong>{c.name}</strong><small>{c.category}</small></Link><JoinCircle id={c.id} name={c.name} /></div>)}</div>;
    case "itinerary": return <ol className="fc-ai-plan">{block.stops.map((s, i) => { const words = <><strong>{s.title}</strong><small>{s.note}</small></>; return <li key={i}><time>{s.when}</time><span>{s.to === "watch" ? <Link to="/where-to-watch">{words}</Link> : s.to === "party" && s.id ? <Link to="/watch-parties/$id" params={{ id: s.id }}>{words}</Link> : s.to === "circle" ? <Link to="/circles">{words}</Link> : s.to === "tickets" ? <Link to="/tickets">{words}</Link> : words}</span></li>; })}</ol>;
    case "invite": return <Invite text={block.text} path={block.path} />;
    case "athletes": return <div className="fc-ai-stack">{block.athletes.map(a => <div key={a.id} className="fc-ai-athlete"><img src={a.photo} alt="" loading="lazy" /><div><strong>{a.name}</strong><small>{a.sport}</small>{athleteEvents(a).map(e => <ExclusiveEventLink key={e.id} id={e.id} className="fc-ai-more">{e.title}<ArrowUpRight aria-hidden="true" /></ExclusiveEventLink>)}</div></div>)}<p className="fc-ai-fine">Design previews for Players Circle members. Not live events.</p></div>;
    case "host": return <Host game={block.game} guests={block.guests} city={block.city} />;
    case "confirm": return <Rsvp block={block} />;
    case "trip": return <TripCard trip={block.trip} hotels={block.hotels} food={block.food} />;
    case "plans": return <Plans />;
    case "handoff": return <Confirm icon={<MapPin aria-hidden="true" />} label={block.button} question={block.text} yes={`Open ${block.site}`} done={`${block.site} is open in a new tab.`} onYes={() => { window.open(block.url, "_blank", "noopener,noreferrer"); }} />;
    case "locate": return <Locate block={block} onAsk={onAsk} />;
    case "standings": return <Standings block={block} />;
    case "news": return <ul className="fc-ai-links">{block.stories.map(n => <li key={n.url}><a href={n.url} target="_blank" rel="noopener noreferrer"><span>{n.title}<small>ESPN{dayOf(n.at) && ` · ${dayOf(n.at)}`}</small></span><ArrowUpRight aria-hidden="true" /></a></li>)}</ul>;
    case "injuries": return <ul className="fc-ai-hurt">{block.injuries.map(i => <li key={i.player}><strong>{i.player}</strong><em>{i.status}</em>{i.note && <small>{i.note}</small>}</li>)}</ul>;
    case "stats": return <div className="fc-ai-stack">{block.facts.score && <p className="fc-ai-score">{block.facts.score}<small>{block.facts.detail}</small></p>}<ul className="fc-ai-hurt">{block.facts.leaders.map(l => <li key={l.team + l.what}><strong>{l.player}</strong><em>{l.line}</em><small>{l.what} · {callName(l.team)}</small></li>)}</ul></div>;
    case "memory": return <Remembered id={block.id} text={block.text} />;
    case "ideas": return <div className="fc-ai-ideas">{block.ideas.map(i => <button key={i} type="button" onClick={() => { move("blink"); onAsk(i); }}>{i}</button>)}</div>;
  }
}
export function Blocks({ blocks, onAsk }: { blocks: Block[]; onAsk: (text: string) => void }) {
  return <>{blocks.map((block, i) => block.kind === "ideas" ? <Body key={i} block={block} onAsk={onAsk} /> : <Emerge key={i} index={i}><section aria-label={block.title}><h2>{block.title}</h2><Body block={block} onAsk={onAsk} /></section></Emerge>)}</>;
}
