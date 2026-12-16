import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { motion, useReducedMotion, useSpring } from "motion/react";
import { BellPlus, CalendarDays, Check, ChevronLeft, Clock3, Maximize, SlidersHorizontal, ChevronRight, CircleAlert, Layers, MoreHorizontal, Utensils, Search, X, ExternalLink, MapPin, Minus, Plus, Share2, ShieldCheck, Ticket, UsersRound } from "lucide-react";
import playoffLogo from "@/assets/fancircle/college-football-playoff-logo.jpg.asset.json";
import matchupArt from "@/assets/fancircle/miami-texas-tech-popout.webp.asset.json";
import matchupHeads from "@/assets/fancircle/miami-texas-tech-heads.webp.asset.json";
import miamiMark from "@/assets/teams/team-miami-hurricanes-logo.png.asset.json";
import texasTechMark from "@/assets/teams/team-texas-tech-red-raiders-logo.png.asset.json";
import { loadGame, loadScores, loadUpcomingGames, playoffRound, type GameVenue, type ScoreGame, type ScoreLeague } from "@/lib/fancircle/scores";
import { matchupCounts } from "@/lib/fancircle/homeScreen";
import { communitiesForTeam } from "@/lib/fancircle/teamContent";
import { FEATURED_GAME, MAX_TICKETS, TICKET_INVENTORY_VERIFIED, TICKET_LEVELS, clampQty, firstOpenSection, gameTimeET, groupTicketRequest, isScoreLeague, levelById, matchupTitle, money, sideLabel, purchaseOutcome, sampleSeats, seatGeekUrl, sectionById, stadiumSections, ticketTotals, upcomingTicketGames, searchTicketGames, ticketSearchDays, mergeGames, TICKET_SEARCH_DAYS, ticketSportMatches, ticketSportConnected, type TicketLevelId, type TicketSearch } from "@/lib/fancircle/tickets";
import { useFanCirclePreview } from "./PreviewContext";
import { useShareSheet } from "./ShareSheet";
import { SeatMap } from "./SeatMap";
import { SAMPLE_RESTAURANTS } from "@/lib/fancircle/watchParties";
import nflVenue from "@/assets/fancircle/tickets-venue-nfl.webp.asset.json";
import nflLogo from "@/assets/fancircle/league-logo-nfl.png.asset.json";
import nbaVenue from "@/assets/fancircle/tickets-venue-nba.webp.asset.json";
import nbaLogo from "@/assets/fancircle/league-logo-nba.png.asset.json";
import ncaaVenue from "@/assets/fancircle/tickets-venue-ncaa.webp.asset.json";
import ncaaLogo from "@/assets/fancircle/league-logo-ncaa.png.asset.json";
import mlsVenue from "@/assets/fancircle/tickets-venue-mls.webp.asset.json";
import mlsLogo from "@/assets/fancircle/league-logo-mls.png.asset.json";
import ufcVenue from "@/assets/fancircle/tickets-venue-ufc.webp.asset.json";
import ufcLogo from "@/assets/fancircle/league-logo-ufc.png.asset.json";
import fieldView from "@/assets/fancircle/hard-rock-field-view.webp.asset.json";
import standsView from "@/assets/fancircle/hard-rock-stands-view.webp.asset.json";
const TICKET_SPORTS = [{ name: "NFL", photo: nflVenue.url, logo: nflLogo.url }, { name: "NBA", photo: nbaVenue.url, logo: nbaLogo.url }, { name: "NCAA", photo: ncaaVenue.url, logo: ncaaLogo.url }, { name: "MLS", photo: mlsVenue.url, logo: mlsLogo.url }, { name: "UFC", photo: ufcVenue.url, logo: ufcLogo.url }];
const MORE_SPORTS = ["All", "MLB", "NHL", "WNBA", "F1", "Tennis"];

/** One glass sport card. The button is the stable hit area; only the face inside tilts, so hover never flickers. */
function SportTile({ name, label, photo, logo, tab, on, onPick }: { name: string; label?: string; photo?: string; logo?: string; tab?: boolean; on: boolean; onPick: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  const follow = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const el = ref.current; if (!el || e.pointerType !== "mouse" || e.buttons) return;
    const r = el.getBoundingClientRect(), x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    el.style.setProperty("--tix-tilt-x", `${((.5 - y) * 16).toFixed(2)}deg`); el.style.setProperty("--tix-tilt-y", `${((x - .5) * 18).toFixed(2)}deg`);
    el.style.setProperty("--tix-shine-x", `${(x * 100).toFixed(1)}%`); el.style.setProperty("--tix-shine-y", `${(y * 100).toFixed(1)}%`);
  };
  const rest = () => { const el = ref.current; if (el) for (const v of ["--tix-tilt-x", "--tix-tilt-y", "--tix-shine-x", "--tix-shine-y"]) el.style.removeProperty(v); };
  return <button ref={ref} type="button" {...(tab ? { role: "tab", "aria-selected": on } : { "aria-expanded": on, "aria-label": label })} className={`fc-tix-sport-tile is-${name.toLowerCase()}${on ? " is-on" : ""}`} onClick={onPick} onPointerMove={follow} onPointerLeave={rest} onPointerDown={rest} onPointerCancel={rest}>
    <span className="fc-tix-sport-face">
      {photo && <img className="fc-tix-sport-photo" src={photo} alt="" width={120} height={120} loading="lazy" />}
      <span className="fc-tix-sport-mark">{logo ? <img src={logo} alt="" loading="lazy" /> : <MoreHorizontal aria-hidden="true" />}</span>
      <strong>{name}</strong>
      <i className="fc-tix-sport-shine" aria-hidden="true" />
    </span>
  </button>;
}

export const FEATURED_ART = matchupArt.url;
/** Same artwork, top strip only, with the backdrop removed where the card edge runs: it sits above the glass rim so the rim shows only between players. */
export const FEATURED_HEADS = matchupHeads.url;
/** The official College Football Playoff mark (owner upload), shown on playoff games only. */
export const PLAYOFF_LOGO = playoffLogo.url;
export function FeaturedMarks() {
  return <div className="fc-featured-marks"><img className="fc-tix-cfp" src={PLAYOFF_LOGO} width={46} height={46} alt="College Football Playoff" /></div>;
}
/** Keep each official team mark beside its own score-feed label on both featured cards. */
export function FeaturedMatchup({ game }: { game: ScoreGame }) {
  return <span className="fc-featured-matchup">
    <span className="fc-featured-team"><img className="fc-featured-team-mark" src={miamiMark.url} width={30} height={30} alt="Miami Hurricanes logo" /><span>{sideLabel(game.home, game.league)}</span></span>
    <span className="fc-featured-vs">vs</span>
    <span className="fc-featured-team"><span>{sideLabel(game.away, game.league)}</span><img className="fc-featured-team-mark" src={texasTechMark.url} width={30} height={30} alt="Texas Tech Red Raiders logo" /></span>
  </span>;
}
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
    rx.set(-(((e.clientY - r.top) / r.height) * 2 - 1) * 6); ry.set((((e.clientX - r.left) / r.width) * 2 - 1) * 7);
  };
  const rest = () => { rx.set(0); ry.set(0); };
  return <div className="fc-tix-tilt" onPointerMove={move} onPointerLeave={rest} onPointerCancel={rest}><motion.div className={className} style={{ rotateX: rx, rotateY: ry }}>{children}</motion.div></div>;
}

function Hero({ game, venue, children }: { game: ScoreGame; venue?: GameVenue | undefined; children?: ReactNode }) {
  const featured = isFeatured(game.league, game.eventId), round = playoffRound(game.note);
  return <Tilt className={`fc-tix-hero${featured ? " is-featured" : ""}`}>
    {featured ? <><img className="fc-tix-hero-art" width={1672} height={941} fetchPriority="high" src={FEATURED_ART} alt="Miami Hurricanes and Texas Tech Red Raiders players" /><img className="fc-tix-hero-pop" width={1672} height={352} src={FEATURED_HEADS} alt="" aria-hidden="true" /></>
      : <div className="fc-tix-hero-logos" style={{ ["--tix-home" as string]: hex(game.home.color) ?? "transparent", ["--tix-away" as string]: hex(game.away.color) ?? "transparent" }}>{game.home.logo && <img src={game.home.logo} alt={game.home.name} />}<i>VS</i>{game.away.logo && <img src={game.away.logo} alt={game.away.name} />}</div>}
    <div className="fc-tix-hero-copy">
      {featured ? <FeaturedMarks /> : round && <img className="fc-tix-cfp" src={PLAYOFF_LOGO} alt="College Football Playoff" />}
      <span className="fc-tix-badge">{round ? `College Football Playoff · ${round}` : game.league}</span>
      <h1 aria-label={matchupTitle(game)}>{featured ? <FeaturedMatchup game={game} /> : matchupTitle(game)}</h1>
      <p>{gameTimeET(game.date)}</p>
      {venue?.name && <p className="fc-tix-venue"><MapPin aria-hidden="true" />{venue.name}{venue.city ? ` · ${venue.city}` : ""}</p>}
    </div>
    {children}
    <i className="fc-tix-hero-sheen" aria-hidden="true" />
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
export function TicketsHome({ league, onLeague, query = "", onQuery }: { league: string; onLeague: (league: string) => void; query?: string; onQuery?: (query: string) => void }) {
  const [games, setGames] = useState<ScoreGame[] | null>(null);
  useEffect(() => { let on = true; loadScores().then(g => { if (on) setGames(g); }).catch(() => { if (on) setGames([]); }); return () => { on = false; }; }, []);
  const all = useMemo(() => upcomingTicketGames(games ?? []), [games]);
  /** The coming week is read only once the fan starts a search, then kept. */
  const [week, setWeek] = useState<ScoreGame[] | null>(null);
  const [text, setText] = useState(query);
  useEffect(() => { setText(query); }, [query]);
  const searching = !!text.trim();
  useEffect(() => { if (!searching || week) return; let on = true; loadUpcomingGames(ticketSearchDays(Date.now())).then(g => { if (on) setWeek(g); }).catch(() => { if (on) setWeek([]); }); return () => { on = false; }; }, [searching, week]);
  const found = useMemo(() => searchTicketGames(mergeGames(games ?? [], week ?? []), text).filter(g => ticketSportMatches(g.league, league)), [games, week, text, league]);
  const type = (value: string) => { setText(value); onQuery?.(value); };
  const lead = useMemo(() => all.find(g => isFeatured(g.league, g.eventId)) ?? games?.find(g => isFeatured(g.league, g.eventId) && g.state === "in") ?? all[0], [all, games]);
  const [moreSports, setMoreSports] = useState(false);
  const [reminderNote, setReminderNote] = useState(false);
  const gamesRef = useRef<HTMLElement>(null);
  /** Choosing a sport filters the games and brings that sport's list into view. */
  const pickSport = (name: string) => { onLeague(name); if (name !== "All") requestAnimationFrame(() => gamesRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" })); };
  const shown = all.filter(g => ticketSportMatches(g.league, league));
  const venue = useTicketGame(lead?.league ?? "", lead?.eventId ?? "").venue;
  return <section className="fc-tix fc-tix-browse">
    <header className="fc-tix-top"><h1>Game Tickets</h1><p>NBA, NFL, College, and More — Get In the Game.</p></header>
    {onQuery && <div className="fc-tix-search" role="search"><Search aria-hidden="true" /><input type="search" aria-label="Search games and tickets" placeholder="Search teams, cities, venues or dates" value={text} onChange={e => type(e.target.value)} enterKeyHint="search" autoComplete="off" />{text && <button type="button" aria-label="Clear search" onClick={() => type("")}><X aria-hidden="true" /></button>}</div>}
    {searching ? null : lead ? <Hero game={lead} venue={venue}><div className="fc-tix-actions fc-tix-feature-actions">
      <Link className="fc-tix-cta" to="/tickets/$league/$id" params={{ league: lead.league, id: lead.eventId }} search={{}}><Ticket aria-hidden="true" />Get Tickets</Link>
      <Link className="fc-tix-ghost" to="/tickets/$league/$id/circle" params={{ league: lead.league, id: lead.eventId }} search={{}}><UsersRound aria-hidden="true" />Go With My Circle</Link>
      <button type="button" className="fc-tix-ghost" onClick={() => setReminderNote(v => !v)} aria-expanded={reminderNote}><BellPlus aria-hidden="true" />Set Reminder</button>
    </div>{reminderNote && <p className="fc-tix-reminder" role="status">Reminders are not connected yet. No notification has been scheduled.</p>}</Hero> : <p className="fc-tix-empty">{games ? "No upcoming games right now." : "Loading games…"}</p>}
    <section className="fc-tix-browse-section" aria-label="Explore by sport">
      <div className="fc-tix-section-head"><h2><Layers aria-hidden="true" />Explore by Sport</h2><button type="button" onClick={() => { setMoreSports(true); onLeague("All"); }}>See All Sports<ChevronRight aria-hidden="true" /></button></div>
      <div className="fc-tix-sport-tiles" role="tablist" aria-label="Choose a sport">{TICKET_SPORTS.map(sport => <SportTile key={sport.name} {...sport} tab on={league === sport.name} onPick={() => pickSport(sport.name)} />)}<SportTile name="More" label="More sports" on={moreSports} onPick={() => setMoreSports(v => !v)} /></div>
      {moreSports && <div className="fc-tix-chips" role="tablist" aria-label="More ticket sports">{MORE_SPORTS.map(name => <button key={name} type="button" role="tab" aria-selected={league === name} className={league === name ? "is-on" : ""} onClick={() => pickSport(name)}>{name}</button>)}</div>}
    </section>
    {searching && <section ref={gamesRef} className="fc-tix-browse-section" aria-label="Ticket search results">
      <div className="fc-tix-section-head"><h2><Ticket aria-hidden="true" />{week ? `${found.length} ${found.length === 1 ? "Game" : "Games"} Found` : "Searching…"}</h2>{league !== "All" && <button type="button" onClick={() => onLeague("All")}>All Sports<ChevronRight aria-hidden="true" /></button>}</div>
      {found.length ? <ul className="fc-tix-results">{found.slice(0, 40).map(g => <li key={g.id}>
        <Link className="fc-tix-result-main" to="/tickets/$league/$id" params={{ league: g.league, id: g.eventId }} search={{}}>
          <span className="fc-tix-game-logos">{g.home.logo && <img src={g.home.logo} alt="" loading="lazy" />}{g.away.logo && <img src={g.away.logo} alt="" loading="lazy" />}</span>
          <span className="fc-tix-game-copy"><small>{playoffRound(g.note) ? `CFP · ${playoffRound(g.note)}` : g.league}</small><strong>{matchupTitle(g)}</strong><em>{gameTimeET(g.date)}</em>{g.venue && <i><MapPin aria-hidden="true" />{[g.venue, g.city].filter(Boolean).join(" · ")}</i>}</span>
        </Link>
        <div className="fc-tix-result-actions">
          <Link className="fc-tix-cta" to="/tickets/$league/$id" params={{ league: g.league, id: g.eventId }} search={{}} aria-label={`Get tickets for ${matchupTitle(g)}`}><Ticket aria-hidden="true" />Get Tickets</Link>
          <a className="fc-tix-ghost" href={seatGeekUrl(g.home.name, g.away.name)} target="_blank" rel="noopener noreferrer" aria-label={`Buy ${matchupTitle(g)} on SeatGeek`}><ExternalLink aria-hidden="true" />Buy on SeatGeek</a>
        </div>
      </li>)}</ul> : <p className="fc-tix-empty">{!week ? `Looking through the next ${TICKET_SEARCH_DAYS} days of games…` : `No upcoming ${league === "All" ? "" : `${league} `}games match “${text.trim()}” in the next ${TICKET_SEARCH_DAYS} days.`}</p>}
      {week && <p className="fc-tix-venue-note">Real games from the live scores feed · purchases are completed on SeatGeek</p>}
    </section>}
    {!searching && <section className="fc-tix-browse-section" aria-label="Restaurants and bars">
      <div className="fc-tix-section-head"><h2><Utensils aria-hidden="true" />Restaurants &amp; Bars</h2><Link to="/discover">Explore<ChevronRight aria-hidden="true" /></Link></div>
      <p className="fc-tix-venue-note">Sample venue ideas · not confirmed partners or reservations</p>
      <div className="fc-tix-venue-rail">{SAMPLE_RESTAURANTS.map(r => <Link key={r.name} to="/watch-parties/new" className="fc-tix-venue-card"><img src={r.image} alt="" width={220} height={180} loading="lazy" /><div><strong>{r.name}</strong><small>Sample venue</small></div></Link>)}</div>
    </section>}
    {!searching && <section ref={gamesRef} className="fc-tix-browse-section fc-tix-upcoming" aria-label="Upcoming ticket games">
      <div className="fc-tix-section-head"><h2><CalendarDays aria-hidden="true" />Upcoming Games</h2>{league !== "All" && <button type="button" onClick={() => onLeague("All")}>See All<ChevronRight aria-hidden="true" /></button>}</div>
      {!!shown.length ? <ul className="fc-tix-games">{shown.slice(0, 30).map(g => <li key={g.id}><Link to="/tickets/$league/$id" params={{ league: g.league, id: g.eventId }} search={{}}>
        <span className="fc-tix-game-logos">{g.home.logo && <img src={g.home.logo} alt="" loading="lazy" />}{g.away.logo && <img src={g.away.logo} alt="" loading="lazy" />}</span>
        <span className="fc-tix-game-copy"><small>{playoffRound(g.note) ? `CFP · ${playoffRound(g.note)}` : g.league}</small><strong>{matchupTitle(g)}</strong><em>{gameTimeET(g.date)}</em></span>
        <Ticket aria-hidden="true" />
      </Link></li>)}</ul> : <p className="fc-tix-empty">{!games ? "Loading games…" : !ticketSportConnected(league) ? `${league} ticket events are not connected yet.` : `No upcoming ${league === "All" ? "" : `${league} `}games in the current feed.`}</p>}
    </section>}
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

type Picked = { id: string; price: number; row: number; seats: string };
type StadiumView = { src: string; alt: string };
/** Stadium pictures for a game: the owner's illustrative renders for the featured matchup, then the venue photo from the scores feed. */
function stadiumViews(game: ScoreGame, venue: GameVenue | undefined, standsFirst: boolean): StadiumView[] {
  const sample = isFeatured(game.league, game.eventId) ? [{ src: fieldView.url, alt: "Illustrative view across the field at Hard Rock Stadium" }, { src: standsView.url, alt: "Illustrative view from the stands at Hard Rock Stadium" }] : [];
  return [...(standsFirst ? sample.reverse() : sample), ...(venue?.image ? [{ src: venue.image, alt: `Inside ${venue.name}` }] : [])];
}

/** The matchup strip that leads the seat screens: logos, names, round, date, time and venue. */
function MatchBanner({ game, venue }: { game: ScoreGame; venue?: GameVenue | undefined }) {
  const round = playoffRound(game.note), [day, time] = gameTimeET(game.date).split(" • ");
  const side = (s: ScoreGame["home"], cls: string) => <div className={`fc-tix-ban-side ${cls}`}>{s.logo && <img src={s.logo} alt="" width={44} height={44} />}<strong>{sideLabel(s, game.league)}{s.short && s.name.startsWith(s.short) && <span>{s.name.slice(s.short.length).trim()}</span>}</strong></div>;
  return <div className="fc-tix-ban" role="group" aria-label={matchupTitle(game)} style={{ ["--tix-home" as string]: isFeatured(game.league, game.eventId) ? "oklch(.68 .19 150)" : hex(game.home.color) ?? "oklch(.8 .16 150)", ["--tix-away" as string]: hex(game.away.color) ?? "oklch(.7 .22 22)" }}>
    {side(game.home, "is-home")}
    <div className="fc-tix-ban-mid">{round ? <><img src={PLAYOFF_LOGO} alt="College Football Playoff" width={34} height={34} /><em>{round}</em></> : <em>{game.league}</em>}</div>
    {side(game.away, "is-away")}
    <ul><li><CalendarDays aria-hidden="true" />{day}</li>{time && <li><Clock3 aria-hidden="true" />{time}</li>}{venue?.name && <li><MapPin aria-hidden="true" />{venue.name}</li>}</ul>
  </div>;
}

/** Stadium pictures with thumbnails. Always labelled a sample: none of them is the view from a particular seat. */
function SeatViewer({ views, picked, tall = false, back, expand }: { views: StadiumView[]; picked: Picked | null; tall?: boolean; back?: ReactNode; expand?: ReactNode }) {
  const [at, setAt] = useState(0), shown = views[Math.min(at, views.length - 1)];
  return <section className={`fc-tix-viewer${tall ? " is-tall" : ""}`} aria-label="View from seat">
    <header>{back}<div><h2>View from Seat</h2><p>{picked ? `Section ${picked.id} • Row ${picked.row} • ${picked.seats}` : "Tap a section on the map"}</p></div>{expand}</header>
    {shown ? <figure><img src={shown.src} alt={shown.alt} /><figcaption>Sample stadium view · not this exact seat</figcaption></figure> : <div className="fc-tix-view-none">No stadium photo for this venue yet.</div>}
    {views.length > 1 && <div className="fc-tix-thumbs" role="group" aria-label="Stadium photos">{views.map((v, i) => <button key={v.src} type="button" aria-label={`Photo ${i + 1}`} aria-pressed={i === at} onClick={() => setAt(i)}><img src={v.src} alt="" loading="lazy" /></button>)}</div>}
  </section>;
}

function PickedCard({ picked, thumb, children }: { picked: Picked; thumb?: string | undefined; children?: ReactNode }) {
  return <div className="fc-tix-picked" aria-live="polite">
    <div className="fc-tix-picked-row">{thumb && <span className="fc-tix-picked-thumb"><img src={thumb} alt="" /><MapPin aria-hidden="true" /></span>}
      <div><strong>Section {picked.id}</strong><small>Row {picked.row} • {picked.seats}</small></div>
      <p><b>{money(picked.price)}</b>each</p></div>
    {children}
  </div>;
}

/** Step 2: the seating map. */
export function SeatSelection({ league, id, search, onChange }: StepProps) {
  const sections = useMemo(() => stadiumSections(`${league}/${id}`), [league, id]);
  const qty = clampQty(search.qty ?? 2), level = levelById(search.level)?.id, section = sectionById(sections, search.section);
  const picked: Picked | null = section ? { id: section.id, price: section.level.price, ...sampleSeats(section.id, qty) } : null;
  const [filters, setFilters] = useState(false);
  const next = (change: TicketSearch) => { const merged = { ...search, qty, ...change }; if (!merged.level) delete merged.level; onChange(merged); };
  return <Shell league={league} id={id}>{(game, venue) => { const views = stadiumViews(game, venue, false); return <>
    <h1 className="sr-only">Select Your Seats</h1>
    <MatchBanner game={game} venue={venue} />
    <Steps at={0} />
    <SeatViewer views={views} picked={picked} expand={picked && <Link className="fc-tix-round" aria-label="Open full view" to="/tickets/$league/$id/view" params={{ league, id }} search={{ section: picked.id, qty }}><Maximize aria-hidden="true" /></Link>} />
    <SeatMap sections={sections} marks={[game.home.logo, playoffRound(game.note) ? PLAYOFF_LOGO : undefined, game.away.logo]} {...(picked ? { selected: picked.id } : {})} {...(level ? { level: level as TicketLevelId } : {})} onSelect={sectionId => next({ section: sectionId })}>
      <button type="button" className="fc-tix-filter" aria-expanded={filters} onClick={() => setFilters(v => !v)}><SlidersHorizontal aria-hidden="true" />Filters</button>
    </SeatMap>
    {filters && <div className="fc-tix-chips" role="tablist" aria-label="Filter by level">{[{ id: "", name: "All", price: 0 }, ...TICKET_LEVELS].map(l => <button key={l.name} type="button" role="tab" aria-selected={(level ?? "") === l.id} className={(level ?? "") === l.id ? "is-on" : ""} onClick={() => next({ level: l.id })}>{l.name}{l.price ? ` · $${l.price}+` : ""}</button>)}</div>}
    {picked ? <PickedCard picked={picked} thumb={views[0]?.src}><Quantity qty={qty} onChange={n => next({ qty: n })} /><p className="fc-tix-picked-total"><span>Total with fees</span><b>{money(ticketTotals(picked.price, qty).total)}</b></p></PickedCard> : <p className="fc-tix-empty">Tap an available section on the map.</p>}
    {picked && <Link className="fc-tix-cta is-big" to="/tickets/$league/$id/checkout" params={{ league, id }} search={{ section: picked.id, qty }}><Ticket aria-hidden="true" />Continue to Checkout</Link>}
    <p className="fc-tix-note"><CircleAlert aria-hidden="true" />Seating map is illustrative, not {venue?.name ?? "the venue"}’s official chart. Sample seats and prices; live tickets are on SeatGeek.</p>
  </>; }}</Shell>;
}

/** Stadium pictures for a chosen section; never passed off as the view from a particular seat. */
export function SeatView({ league, id, search }: StepProps) {
  const sections = useMemo(() => stadiumSections(`${league}/${id}`), [league, id]);
  const qty = clampQty(search.qty ?? 2), section = sectionById(sections, search.section);
  const picked: Picked | null = section ? { id: section.id, price: section.level.price, ...sampleSeats(section.id, qty) } : null;
  const seatsSearch = { ...(picked ? { section: picked.id } : {}), qty };
  return <Shell league={league} id={id}>{(game, venue) => { const views = stadiumViews(game, venue, true); return <>
    <h1 className="sr-only">View From Seat</h1>
    <MatchBanner game={game} venue={venue} />
    <Steps at={0} />
    <SeatViewer tall views={views} picked={picked} back={<Link className="fc-tix-round is-plain" aria-label="Back to Map" to="/tickets/$league/$id/seats" params={{ league, id }} search={seatsSearch}><ChevronLeft aria-hidden="true" /></Link>} />
    {picked ? <><PickedCard picked={picked} thumb={views[0]?.src} />
      <Link className="fc-tix-cta is-big" to="/tickets/$league/$id/checkout" params={{ league, id }} search={{ section: picked.id, qty }}><Ticket aria-hidden="true" />Select This Seat</Link></>
      : <Link className="fc-tix-cta is-big" to="/tickets/$league/$id/seats" params={{ league, id }} search={{ qty }}>Choose a Section</Link>}
    <p className="fc-tix-note"><CircleAlert aria-hidden="true" />360° and per-seat views switch on when verified panoramic photos are available for this venue.</p>
  </>; }}</Shell>;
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
