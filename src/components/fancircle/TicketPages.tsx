import { useEffect, useMemo, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { motion, useReducedMotion, useSpring } from "motion/react";
import { BellPlus, CalendarDays, Check, ChevronRight, CircleAlert, Layers, MoreHorizontal, Utensils, ExternalLink, Eye, MapPin, Minus, Plus, Share2, ShieldCheck, Ticket, UsersRound } from "lucide-react";
import playoffLogo from "@/assets/fancircle/college-football-playoff-logo.jpg.asset.json";
import matchupArt from "@/assets/fancircle/miami-texas-tech-popout.webp.asset.json";
import { loadGame, loadScores, playoffRound, type GameVenue, type ScoreGame, type ScoreLeague } from "@/lib/fancircle/scores";
import { matchupCounts } from "@/lib/fancircle/homeScreen";
import { communitiesForTeam } from "@/lib/fancircle/teamContent";
import { FEATURED_GAME, MAX_TICKETS, TICKET_INVENTORY_VERIFIED, TICKET_LEVELS, clampQty, firstOpenSection, gameTimeET, groupTicketRequest, isScoreLeague, levelById, matchupTitle, money, purchaseOutcome, sampleSeats, seatGeekUrl, sectionById, stadiumSections, ticketTotals, upcomingTicketGames, ticketSportMatches, type TicketLevelId, type TicketSearch } from "@/lib/fancircle/tickets";
import { useFanCirclePreview } from "./PreviewContext";
import { useShareSheet } from "./ShareSheet";
import { SeatMap } from "./SeatMap";
import { SAMPLE_RESTAURANTS } from "@/lib/fancircle/watchParties";
import nflTile from "@/assets/fancircle/tickets-sport-nfl.webp.asset.json";
import nbaTile from "@/assets/fancircle/tickets-sport-nba.webp.asset.json";
import ncaaTile from "@/assets/fancircle/tickets-sport-ncaa.webp.asset.json";
import mlsTile from "@/assets/fancircle/tickets-sport-mls.webp.asset.json";
import ufcTile from "@/assets/fancircle/tickets-sport-ufc.webp.asset.json";
const TICKET_SPORTS = [{ name: "NFL", image: nflTile.url }, { name: "NBA", image: nbaTile.url }, { name: "NCAA", image: ncaaTile.url }, { name: "MLS", image: mlsTile.url }, { name: "UFC", image: ufcTile.url }];

export const FEATURED_ART = matchupArt.url;
/** The official College Football Playoff mark (owner upload), shown on playoff games only. */
export const PLAYOFF_LOGO = playoffLogo.url;
export const isFeatured = (league: string, eventId: string) => league === FEATURED_GAME.league && eventId === FEATURED_GAME.eventId;
type StepProps = { league: string; id: string; search: TicketSearch; onChange: (next: TicketSearch) => void };
const hex = (color?: string) => color ? `#${color.replace("#", "")}` : undefined;

function useTicketGame(league: string, id: string) {
  const [state, setState] = useState<{ game: ScoreGame | null; venue?: GameVenue; done: boolean }>({ game: null, done: false });
  useEffect(() => {
    let on = true; setState({ game: null, done: false });
    if (!isScoreLeague(league)) { setState({ game: null, done: true }); return; }
    loadGame(league, id, 0).then(d => { if (on) setState({ game: d.game, done: true, ...(d.venue ? { venue: d.venue } : {}) }); }).catch(() => { if (on) setState({ game: null, done: true }); });
    return () => { on = false; };
  }, [league, id]);
  return state;
}

/** Desktop only: the panel leans gently toward the mouse. */
function Tilt({ children, className }: { children: ReactNode; className: string }) {
  const reduce = useReducedMotion(), rx = useSpring(0, { stiffness: 170, damping: 22 }), ry = useSpring(0, { stiffness: 170, damping: 22 });
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== "mouse" || e.buttons) return;
    const r = e.currentTarget.getBoundingClientRect();
    rx.set(-(((e.clientY - r.top) / r.height) * 2 - 1) * 3.5); ry.set((((e.clientX - r.left) / r.width) * 2 - 1) * 3.5);
  };
  const rest = () => { rx.set(0); ry.set(0); };
  return <div className="fc-tix-tilt" onPointerMove={move} onPointerLeave={rest} onPointerDown={rest}><motion.div className={className} style={{ rotateX: rx, rotateY: ry }}>{children}</motion.div></div>;
}

function Hero({ game, venue, children }: { game: ScoreGame; venue?: GameVenue | undefined; children?: ReactNode }) {
  const featured = isFeatured(game.league, game.eventId), round = playoffRound(game.note);
  return <Tilt className={`fc-tix-hero${featured ? " is-featured" : ""}`}>
    {featured ? <img className="fc-tix-hero-art" width={1672} height={941} fetchPriority="high" src={FEATURED_ART} alt="Miami Hurricanes and Texas Tech Red Raiders players" />
      : <div className="fc-tix-hero-logos" style={{ ["--tix-home" as string]: hex(game.home.color) ?? "transparent", ["--tix-away" as string]: hex(game.away.color) ?? "transparent" }}>{game.home.logo && <img src={game.home.logo} alt={game.home.name} />}<i>VS</i>{game.away.logo && <img src={game.away.logo} alt={game.away.name} />}</div>}
    <div className="fc-tix-hero-copy">
      {round && <img className="fc-tix-cfp" src={PLAYOFF_LOGO} alt="College Football Playoff" />}
      <span className="fc-tix-badge">{round ? `College Football Playoff · ${round}` : game.league}</span>
      <h1>{matchupTitle(game)}</h1>
      <p>{gameTimeET(game.date)}</p>
      {venue?.name && <p className="fc-tix-venue"><MapPin aria-hidden="true" />{venue.name}{venue.city ? ` · ${venue.city}` : ""}</p>}
    </div>
    {children}
  </Tilt>;
}

function Steps({ at }: { at: 0 | 1 | 2 }) {
  return <ol className="fc-tix-steps" aria-label="Purchase steps">{["Select Seats", "Checkout", "Confirmation"].map((label, i) => <li key={label} className={i < at ? "is-done" : i === at ? "is-now" : ""} aria-current={i === at ? "step" : undefined}><span>{i < at ? <Check aria-hidden="true" /> : i + 1}</span>{label}</li>)}</ol>;
}

function Quantity({ qty, onChange }: { qty: number; onChange: (qty: number) => void }) {
  return <div className="fc-tix-qty"><span>Tickets</span><div><button type="button" aria-label="Fewer tickets" disabled={qty <= 1} onClick={() => onChange(qty - 1)}><Minus /></button><strong aria-live="polite">{qty}</strong><button type="button" aria-label="More tickets" disabled={qty >= MAX_TICKETS} onClick={() => onChange(qty + 1)}><Plus /></button></div></div>;
}

function Totals({ price, qty }: { price: number; qty: number }) {
  const t = ticketTotals(price, qty);
  return <dl className="fc-tix-totals"><div><dt>Tickets ({t.qty} × {money(price)})</dt><dd>{money(t.subtotal)}</dd></div><div><dt>Service fees</dt><dd>{money(t.fees)}</dd></div><div className="is-total"><dt>Total</dt><dd>{money(t.total)}</dd></div></dl>;
}

const SampleNote = () => <p className="fc-tix-note"><CircleAlert aria-hidden="true" />Sample seats and prices for preview. Live inventory and checkout are on SeatGeek.</p>;
function SeatGeekLink({ game, primary = false }: { game: ScoreGame; primary?: boolean }) {
  return <a className={primary ? "fc-tix-cta" : "fc-tix-ghost"} href={seatGeekUrl(game.home.name, game.away.name)} target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden="true" />{primary ? "Buy on SeatGeek" : "See real tickets on SeatGeek"}</a>;
}

function Shell({ league, id, children }: { league: string; id: string; children: (game: ScoreGame, venue?: GameVenue) => ReactNode }) {
  const { game, venue, done } = useTicketGame(league, id);
  return <section className="fc-tix">{game ? <motion.div className="fc-tix-flow" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .35, ease: [.22, 1, .36, 1] }}>{children(game, venue)}</motion.div>
    : <p className="fc-tix-empty">{done ? "This game isn’t available right now." : "Loading the game…"}</p>}{done && !game && <Link className="fc-tix-ghost" to="/tickets" search={{}}>Browse games</Link>}</section>;
}

/** Game Tickets: the featured game, then every upcoming game from the scores feed. */
export function TicketsHome({ league, onLeague }: { league: string; onLeague: (league: string) => void }) {
  const [games, setGames] = useState<ScoreGame[] | null>(null);
  useEffect(() => { let on = true; loadScores().then(g => { if (on) setGames(g); }).catch(() => { if (on) setGames([]); }); return () => { on = false; }; }, []);
  const all = useMemo(() => upcomingTicketGames(games ?? []), [games]);
  const lead = useMemo(() => all.find(g => isFeatured(g.league, g.eventId)) ?? games?.find(g => isFeatured(g.league, g.eventId) && g.state === "in") ?? all[0], [all, games]);
  const [moreSports, setMoreSports] = useState(false);
  const [reminderNote, setReminderNote] = useState(false);
  const shown = all.filter(g => ticketSportMatches(g.league, league));
  const venue = useTicketGame(lead?.league ?? "", lead?.eventId ?? "").venue;
  return <section className="fc-tix fc-tix-browse">
    <header className="fc-tix-top"><h1>Game Tickets</h1><p>NBA, NFL, College, and More — Get In the Game.</p></header>
    {lead ? <Hero game={lead} venue={venue}><div className="fc-tix-actions fc-tix-feature-actions">
      <Link className="fc-tix-cta" to="/tickets/$league/$id" params={{ league: lead.league, id: lead.eventId }} search={{}}><Ticket aria-hidden="true" />Get Tickets</Link>
      <Link className="fc-tix-ghost" to="/tickets/$league/$id/circle" params={{ league: lead.league, id: lead.eventId }} search={{}}><UsersRound aria-hidden="true" />Go With My Circle</Link>
      <button type="button" className="fc-tix-ghost" onClick={() => setReminderNote(v => !v)} aria-expanded={reminderNote}><BellPlus aria-hidden="true" />Set Reminder</button>
    </div>{reminderNote && <p className="fc-tix-reminder" role="status">Reminders are not connected yet. No notification has been scheduled.</p>}</Hero> : <p className="fc-tix-empty">{games ? "No upcoming games right now." : "Loading games…"}</p>}
    <section className="fc-tix-browse-section" aria-label="Explore by sport">
      <div className="fc-tix-section-head"><h2><Layers aria-hidden="true" />Explore by Sport</h2><button type="button" onClick={() => { setMoreSports(true); onLeague("All"); }}>See All Sports<ChevronRight aria-hidden="true" /></button></div>
      <div className="fc-tix-sport-tiles" role="tablist" aria-label="Choose a sport">{TICKET_SPORTS.map(sport => <button key={sport.name} type="button" role="tab" aria-selected={league === sport.name} className={`fc-tix-sport-tile is-${sport.name.toLowerCase()}`} onClick={() => onLeague(sport.name)}><img src={sport.image} alt="" width={103} height={79} loading="lazy" /><strong>{sport.name}</strong></button>)}<button type="button" className="fc-tix-sport-tile" aria-label="More sports" aria-expanded={moreSports} onClick={() => setMoreSports(v => !v)}><MoreHorizontal aria-hidden="true" /><strong>More</strong></button></div>
      {moreSports && <div className="fc-tix-chips" role="tablist" aria-label="More ticket sports">{["All", "NHL", "MLB", "WNBA", "CFB", "CBB"].map(name => <button key={name} type="button" role="tab" aria-selected={league === name} className={league === name ? "is-on" : ""} onClick={() => onLeague(name)}>{name}</button>)}</div>}
    </section>
    <section className="fc-tix-browse-section" aria-label="Restaurants and bars">
      <div className="fc-tix-section-head"><h2><Utensils aria-hidden="true" />Restaurants &amp; Bars</h2><Link to="/discover">Explore<ChevronRight aria-hidden="true" /></Link></div>
      <p className="fc-tix-venue-note">Sample venue ideas · not confirmed partners or reservations</p>
      <div className="fc-tix-venue-rail">{SAMPLE_RESTAURANTS.map(r => <Link key={r.name} to="/watch-parties/new" className="fc-tix-venue-card"><img src={r.image} alt="" width={220} height={180} loading="lazy" /><div><strong>{r.name}</strong><small>Sample venue</small></div></Link>)}</div>
    </section>
    <section className="fc-tix-browse-section" aria-label="Upcoming ticket games">
      <div className="fc-tix-section-head"><h2><CalendarDays aria-hidden="true" />Upcoming Games</h2>{league !== "All" && <button type="button" onClick={() => onLeague("All")}>See All<ChevronRight aria-hidden="true" /></button>}</div>
      {!!shown.length ? <ul className="fc-tix-games">{shown.slice(0, 30).map(g => <li key={g.id}><Link to="/tickets/$league/$id" params={{ league: g.league, id: g.eventId }} search={{}}>
        <span className="fc-tix-game-logos">{g.home.logo && <img src={g.home.logo} alt="" loading="lazy" />}{g.away.logo && <img src={g.away.logo} alt="" loading="lazy" />}</span>
        <span className="fc-tix-game-copy"><small>{playoffRound(g.note) ? `CFP · ${playoffRound(g.note)}` : g.league}</small><strong>{matchupTitle(g)}</strong><em>{gameTimeET(g.date)}</em></span>
        <Ticket aria-hidden="true" />
      </Link></li>)}</ul> : <p className="fc-tix-empty">{!games ? "Loading games…" : league === "UFC" ? "UFC ticket events are not connected yet." : `No upcoming ${league === "All" ? "" : `${league} `}games in the current feed.`}</p>}
    </section>
    <p className="fc-tix-foot">Games, teams, seeds and times come from the live scores feed.</p>
  </section>;
}

/** Step 1: choose a level and how many tickets. */
export function SelectTickets({ league, id, search, onChange }: StepProps) {
  const level = levelById(search.level) ?? TICKET_LEVELS[0]!, qty = clampQty(search.qty ?? 2);
  const open = useMemo(() => firstOpenSection(stadiumSections(`${league}/${id}`), level.id), [league, id, level.id]);
  return <Shell league={league} id={id}>{(game, venue) => <>
    <Hero game={game} venue={venue} />
    <h2 className="fc-tix-h2">Select Tickets</h2>
    <div className="fc-tix-levels" role="radiogroup" aria-label="Ticket level">{TICKET_LEVELS.map(l => <button key={l.id} type="button" role="radio" aria-checked={l.id === level.id} className={l.id === level.id ? "is-on" : ""} onClick={() => onChange({ level: l.id, qty })}><span><strong>{l.name}</strong><small>Sections {l.first}–{l.first + l.count - 1}</small></span><b>{money(l.price).replace(".00", "")}+</b></button>)}</div>
    <div className="fc-tix-panel"><Quantity qty={qty} onChange={n => onChange({ level: level.id, qty: n })} /><Totals price={level.price} qty={qty} /></div>
    <SampleNote />
    <div className="fc-tix-actions is-stack">
      <Link className="fc-tix-cta" to="/tickets/$league/$id/seats" params={{ league, id }} search={{ level: level.id, qty }}>Choose Seats</Link>
      {open && <Link className="fc-tix-ghost" to="/tickets/$league/$id/checkout" params={{ league, id }} search={{ section: open.id, qty }}>Best Available · Checkout</Link>}
      <Link className="fc-tix-ghost" to="/tickets/$league/$id/circle" params={{ league, id }} search={{ qty }}><UsersRound aria-hidden="true" />Go With My Circle</Link>
      <SeatGeekLink game={game} />
    </div>
  </>}</Shell>;
}

/** Step 2: the seating map. */
export function SeatSelection({ league, id, search, onChange }: StepProps) {
  const sections = useMemo(() => stadiumSections(`${league}/${id}`), [league, id]);
  const qty = clampQty(search.qty ?? 2), level = levelById(search.level)?.id, picked = sectionById(sections, search.section);
  const seats = picked ? sampleSeats(picked.id, qty) : null;
  const next = (change: TicketSearch) => { const merged = { ...search, qty, ...change }; if (!merged.level) delete merged.level; onChange(merged); };
  return <Shell league={league} id={id}>{(game, venue) => <>
    <header className="fc-tix-top"><h1>Select Your Seats</h1><p>{matchupTitle(game)}{venue?.name ? ` · ${venue.name}` : ""}</p></header>
    <Steps at={0} />
    <div className="fc-tix-chips" role="tablist" aria-label="Filter by level">{[{ id: "", name: "All", price: 0 }, ...TICKET_LEVELS].map(l => <button key={l.name} type="button" role="tab" aria-selected={(level ?? "") === l.id} className={(level ?? "") === l.id ? "is-on" : ""} onClick={() => next({ level: l.id })}>{l.name}{l.price ? ` · $${l.price}+` : ""}</button>)}</div>
    <SeatMap sections={sections} {...(picked ? { selected: picked.id } : {})} {...(level ? { level: level as TicketLevelId } : {})} onSelect={sectionId => next({ section: sectionId })} />
    <p className="fc-tix-foot">Illustrative layout, not {venue?.name ?? "the venue"}’s official seating chart.</p>
    {picked && seats ? <div className="fc-tix-panel" aria-live="polite">
      <div className="fc-tix-seat"><div><small>Section</small><strong>{picked.id}</strong></div><div><small>Row</small><strong>{seats.row}</strong></div><div><small>{qty === 1 ? "Seat" : "Seats"}</small><strong>{seats.seats.replace(/^Seats? /, "")}</strong></div><div><small>Each</small><strong>{money(picked.level.price)}</strong></div></div>
      <Quantity qty={qty} onChange={n => next({ qty: n })} /><Totals price={picked.level.price} qty={qty} />
    </div> : <p className="fc-tix-empty">Tap an available section on the map.</p>}
    <SampleNote />
    {picked && <div className="fc-tix-actions is-stack">
      <Link className="fc-tix-cta" to="/tickets/$league/$id/checkout" params={{ league, id }} search={{ section: picked.id, qty }}>Continue to Checkout</Link>
      <Link className="fc-tix-ghost" to="/tickets/$league/$id/view" params={{ league, id }} search={{ section: picked.id, qty }}><Eye aria-hidden="true" />View From Seat</Link>
    </div>}
  </>}</Shell>;
}

/** The stadium from the scores feed; never passed off as the view from a particular seat. */
export function SeatView({ league, id, search }: StepProps) {
  const sections = useMemo(() => stadiumSections(`${league}/${id}`), [league, id]);
  const qty = clampQty(search.qty ?? 2), picked = sectionById(sections, search.section), seats = picked ? sampleSeats(picked.id, qty) : null;
  return <Shell league={league} id={id}>{(game, venue) => <>
    <header className="fc-tix-top"><h1>View From Seat</h1><p>{matchupTitle(game)}</p></header>
    <figure className="fc-tix-view">{venue?.image ? <img src={venue.image} alt={`Inside ${venue.name}`} /> : <div className="fc-tix-view-none">No stadium photo for this venue yet.</div>}
      <figcaption>{venue?.image ? `${venue.name} · stadium photo, not the exact view from this seat` : "Seat views appear once verified photos exist."}</figcaption></figure>
    <p className="fc-tix-note"><CircleAlert aria-hidden="true" />360° and per-seat views switch on when verified panoramic photos are available for this venue.</p>
    {picked && seats ? <><div className="fc-tix-panel"><div className="fc-tix-seat"><div><small>Section</small><strong>{picked.id}</strong></div><div><small>Row</small><strong>{seats.row}</strong></div><div><small>{qty === 1 ? "Seat" : "Seats"}</small><strong>{seats.seats.replace(/^Seats? /, "")}</strong></div><div><small>Each</small><strong>{money(picked.level.price)}</strong></div></div></div>
      <div className="fc-tix-actions is-stack"><Link className="fc-tix-cta" to="/tickets/$league/$id/checkout" params={{ league, id }} search={{ section: picked.id, qty }}>Select This Seat</Link>
        <Link className="fc-tix-ghost" to="/tickets/$league/$id/seats" params={{ league, id }} search={{ section: picked.id, qty }}>Back to Map</Link></div></>
      : <Link className="fc-tix-cta" to="/tickets/$league/$id/seats" params={{ league, id }} search={{ qty }}>Choose a Section</Link>}
  </>}</Shell>;
}

function OrderCard({ league, id, search }: { league: string; id: string; search: TicketSearch }) {
  const sections = useMemo(() => stadiumSections(`${league}/${id}`), [league, id]);
  const qty = clampQty(search.qty ?? 2), picked = sectionById(sections, search.section);
  if (!picked) return null;
  const seats = sampleSeats(picked.id, qty);
  return <><h2 className="fc-tix-h2">Your Tickets</h2>
    <div className="fc-tix-panel"><div className="fc-tix-ticket"><Ticket aria-hidden="true" /><div><strong>Section {picked.id} · Row {seats.row} · {seats.seats}</strong><small>{picked.level.name} · {qty} {qty === 1 ? "ticket" : "tickets"}</small></div></div></div>
    <h2 className="fc-tix-h2">Order Summary</h2>
    <div className="fc-tix-panel"><Totals price={picked.level.price} qty={qty} /></div></>;
}

/** Step 3: review. Real purchases leave for SeatGeek; the in-app run-through charges nothing. */
export function TicketCheckout({ league, id, search }: StepProps) {
  const has = !!sectionById(stadiumSections(`${league}/${id}`), search.section), qty = clampQty(search.qty ?? 2);
  return <Shell league={league} id={id}>{(game, venue) => <>
    <header className="fc-tix-top"><h1>Checkout</h1></header>
    <Hero game={game} venue={venue} />
    <Steps at={1} />
    {has ? <><OrderCard league={league} id={id} search={search} />
      <h2 className="fc-tix-h2">Payment</h2>
      <div className="fc-tix-panel fc-tix-pay"><ShieldCheck aria-hidden="true" /><div><strong>Secure checkout on SeatGeek</strong><small>{TICKET_INVENTORY_VERIFIED ? "Pay here with verified inventory." : "FanCircle takes no payment yet. Your card is only ever entered on SeatGeek, which holds the live seats and prices."}</small></div></div>
      <div className="fc-tix-actions is-stack"><SeatGeekLink game={game} primary />
        <Link className="fc-tix-ghost" to="/tickets/$league/$id/confirmation" params={{ league, id }} search={{ ...(search.section ? { section: search.section } : {}), qty }}>Try a demo purchase · no charge</Link></div></>
      : <><p className="fc-tix-empty">Choose your seats first.</p><Link className="fc-tix-cta" to="/tickets/$league/$id/seats" params={{ league, id }} search={{ qty }}>Choose Seats</Link></>}
  </>}</Shell>;
}

/** Step 4: only a provider's own confirmation counts; the demo says so plainly. */
export function TicketConfirmation({ league, id, search }: StepProps) {
  const outcome = purchaseOutcome(TICKET_INVENTORY_VERIFIED, false), qty = clampQty(search.qty ?? 2);
  return <Shell league={league} id={id}>{(game, venue) => <>
    <header className="fc-tix-top"><h1>{outcome === "confirmed" ? "You’re Going" : "Demo Complete"}</h1></header>
    <Steps at={2} />
    {outcome === "simulated" && <div className="fc-tix-sim" role="status"><CircleAlert aria-hidden="true" /><div><strong>Simulated purchase</strong><small>No ticket was issued and nothing was charged. Buy real tickets on SeatGeek.</small></div></div>}
    <Hero game={game} venue={venue} />
    <OrderCard league={league} id={id} search={search} />
    <div className="fc-tix-actions is-stack"><SeatGeekLink game={game} primary />
      <Link className="fc-tix-ghost" to="/tickets/$league/$id/circle" params={{ league, id }} search={{ qty }}><UsersRound aria-hidden="true" />Go With My Circle</Link>
      <Link className="fc-tix-ghost" to="/tickets" search={{}}>More Games</Link></div>
  </>}</Shell>;
}

/** Go With My Circle: pick a circle and a group size, invite them, then sit together. */
export function GoWithCircle({ league, id, search, onChange }: StepProps) {
  const p = useFanCirclePreview(), qty = clampQty(search.qty ?? 4);
  const [circleId, setCircleId] = useState("");
  const share = useShareSheet("Come to the game with my circle", `/tickets/${league}/${id}/circle`);
  return <Shell league={league} id={id}>{(game, venue) => {
    const circles = matchupCounts([game.home.name, game.away.name]).teamIds.flatMap(teamId => communitiesForTeam(teamId, p.createdCircles)).filter((c, i, list) => list.findIndex(x => x.id === c.id) === i);
    const chosen = circles.find(c => c.id === circleId) ?? circles.find(c => p.joined.includes(c.id)) ?? circles[0];
    const request = chosen && isScoreLeague(league) ? groupTicketRequest(league as ScoreLeague, id, chosen.id, qty) : null;
    return <>
      <header className="fc-tix-top"><h1>Go With My Circle</h1><p>Bring your circle and sit together.</p></header>
      <Hero game={game} venue={venue} />
      <h2 className="fc-tix-h2">Choose a Circle</h2>
      {circles.length ? <div className="fc-tix-levels" role="radiogroup" aria-label="Circle">{circles.slice(0, 6).map(c => <button key={c.id} type="button" role="radio" aria-checked={c.id === chosen?.id} className={c.id === chosen?.id ? "is-on" : ""} onClick={() => setCircleId(c.id)}><img src={c.image} alt="" loading="lazy" /><span><strong>{c.name}</strong><small>{p.joined.includes(c.id) ? "You’re a member" : c.category}</small></span></button>)}</div>
        : <p className="fc-tix-empty">No circles for these teams yet.</p>}
      <div className="fc-tix-panel"><Quantity qty={qty} onChange={n => onChange({ ...search, qty: n })} /></div>
      {request && <p className="fc-tix-note"><CircleAlert aria-hidden="true" />Group checkout for {request.size} with one shared order arrives with FEVO group ticketing. For now, pick seats together and each buy on SeatGeek.</p>}
      <div className="fc-tix-actions is-stack">
        <Link className="fc-tix-cta" to="/tickets/$league/$id/seats" params={{ league, id }} search={{ qty }}><Ticket aria-hidden="true" />Pick Seats Together</Link>
        <button type="button" className="fc-tix-ghost" onClick={e => share.open(e.currentTarget)}><Share2 aria-hidden="true" />Invite My Circle</button>
        {chosen && <Link className="fc-tix-ghost" to="/circles/$id" params={{ id: chosen.id }}>Open {chosen.name}</Link>}
      </div>
      {share.sheet}
    </>;
  }}</Shell>;
}
