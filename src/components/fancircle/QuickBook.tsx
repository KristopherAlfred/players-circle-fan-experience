import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CalendarDays, Check, ChevronLeft, Clock, MapPin, Search, Star, Tv, Users, UtensilsCrossed, Volume2, X } from "lucide-react";
import { NO_INTERESTS, feedLeagues, useFanInterests } from "@/lib/fancircle/fanInterests";
import { ARRIVALS, GUEST_CHOICES, arrivalTime, bookingDays, confirmQuickBooking, firstOpenStep, searchGames, slotLabel, tableTimes, type BookMode } from "@/lib/fancircle/quickBook";
import { gameDay } from "@/lib/fancircle/reservations";
import { teamById } from "@/lib/fancircle/teamCatalog";
import { gameTimeET, matchupTitle } from "@/lib/fancircle/tickets";
import { findVenues } from "@/lib/fancircle/venues.functions";
import { gameKey, rankVenues, watchGames } from "@/lib/fancircle/whereToWatch";
import { useFanCirclePreview } from "./PreviewContext";
import { useScores } from "./TeamLiveGame";

type Step = "place" | "game" | "guests" | "day" | "time" | "arrive" | "review" | "done";
const STEPS: Record<BookMode, Step[]> = { party: ["place", "game", "guests", "arrive", "review", "done"], table: ["place", "game", "guests", "day", "time", "review", "done"] };
const TITLE: Record<Step, [string, string]> = {
  place: ["Where?", "Tap a place"], game: ["Which game?", "Search or tap the game you want to watch"], guests: ["How many?", "Tap your group size"],
  day: ["What day?", "Tap a day"], time: ["What time?", "Tap the time you'd like"], arrive: ["When will you arrive?", "Counted back from kickoff"],
  review: ["Looks good?", "One tap to confirm"], done: ["", ""],
};

/** Booking by taps: every choice is a button and each tap moves to the next question. Preview only; no venue is contacted. */
export function QuickBookPage({ mode, place: startPlace, game: startGame, onMode }: { mode: BookMode; place?: string | undefined; game?: string | undefined; onMode: (mode: BookMode) => void }) {
  const p = useFanCirclePreview();
  const interests = useFanInterests() ?? NO_INTERESTS;
  const scores = useScores();
  const find = useServerFn(findVenues);
  const city = p.watchPartyCity;
  const [step, setStep] = useState<Step>(firstOpenStep(!!startPlace, !!startGame));
  const [place, setPlace] = useState<{ name: string; mapsUrl: string | null } | null>(startPlace ? { name: startPlace, mapsUrl: null } : null);
  const [game, setGame] = useState<string | null>(startGame ?? null), [gameQuery, setGameQuery] = useState(""), [guests, setGuests] = useState<number | null>(null), [day, setDay] = useState<string | null>(null), [time, setTime] = useState<number | null>(null), [early, setEarly] = useState<number | null>(null), [sound, setSound] = useState(true);
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); }, []);
  useEffect(() => { document.querySelector(".fc-layout")?.scrollTo({ top: 0 }); }, [step]);

  const steps = STEPS[mode], at = steps.indexOf(step);
  const teamNames = useMemo(() => [...new Set([...p.followedTeams.flatMap(id => teamById(id)?.name ?? []), ...p.profile.teams])], [p.followedTeams, p.profile.teams]);
  const venuesQ = useQuery({ queryKey: ["where-to-watch", city, ""], queryFn: () => find({ data: { city, query: "" } }), staleTime: 30 * 60_000, retry: false });
  const venues = useMemo(() => rankVenues(venuesQ.data?.venues ?? []).slice(0, 8), [venuesQ.data]);
  const allGames = useMemo(() => scores ? watchGames(scores, teamNames, feedLeagues(interests).mine, 400) : null, [scores, teamNames, interests]);
  const games = useMemo(() => allGames ? searchGames(allGames, gameQuery).slice(0, gameQuery.trim() ? 20 : 8) : null, [allGames, gameQuery]);
  const chosenGame = allGames?.find(g => gameKey(g) === game);
  const days = now ? bookingDays(now) : [], dayInfo = days.find(d => d.key === day);
  const times = now && day ? tableTimes(day, now) : [];
  const arrival = early === null ? null : chosenGame ? arrivalTime(chosenGame.date, early) : null;
  const when = mode === "table" ? (dayInfo && time !== null ? `${dayInfo.top === "Today" || dayInfo.top === "Tomorrow" ? dayInfo.top : `${dayInfo.top}, ${dayInfo.sub}`} · ${slotLabel(time)}` : null)
    : early === null ? null : arrival ? `Arrive ${arrival}` : ARRIVALS.find(a => a.minutes === early)?.label ?? null;

  const next = () => setStep(steps[Math.min(at + 1, steps.length - 1)]!);
  const pick = (apply: () => void) => { apply(); next(); };
  const switchMode = (m: BookMode) => { if (m === mode) return; onMode(m); setStep(firstOpenStep(!!place, !!game)); };
  const confirm = () => {
    if (!place || guests === null) return;
    if (mode === "party") p.setBooking(confirmQuickBooking(p.booking, { venue: place.name, game: chosenGame ? matchupTitle(chosenGame) : null, guests, sound }));
    p.saveReservation({ id: mode === "party" ? "party" : `table-${Date.now()}`, mode, venue: place.name, mapsUrl: place.mapsUrl, game: chosenGame ? matchupTitle(chosenGame) : null, guests,
      date: mode === "table" ? day : gameDay(chosenGame?.date), time: mode === "table" ? (time === null ? null : slotLabel(time)) : when, eventId: mode === "party" ? p.booking.eventId : null });
    setStep("done");
  };
  const restart = () => { setPlace(null); setGame(null); setGuests(null); setDay(null); setTime(null); setEarly(null); setStep("place"); };

  type Pick = { icon: ReactNode; label: string; to: Step };
  const summary: Pick[] = [];
  if (place) summary.push({ icon: <MapPin size={12} aria-hidden="true" />, label: place.name, to: "place" });
  if (chosenGame || (mode === "party" && steps.indexOf("game") < at)) summary.push({ icon: <Tv size={12} aria-hidden="true" />, label: chosenGame ? matchupTitle(chosenGame) : "Game picked later", to: "game" });
  if (guests !== null) summary.push({ icon: <Users size={12} aria-hidden="true" />, label: `${guests} ${guests === 1 ? "person" : "people"}`, to: "guests" });
  if (when) summary.push({ icon: <Clock size={12} aria-hidden="true" />, label: when, to: mode === "table" ? "day" : "arrive" });

  if (step === "done") return <section className="fc-disc fc-qb">
    <div className="fc-qb-done" role="status">
      <span className="fc-qb-check" aria-hidden="true"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" /><path d="M19 33.5l9 9 18-20" /></svg></span>
      <h1>Confirmed</h1>
      <p>{mode === "party" ? "Your watch party is set. Time to invite your circle." : "Your table request is set."} It’s now on your calendar, Home and My Events.</p>
      <ul className="fc-qb-ticket">{summary.map(s => <li key={s.to}>{s.icon}<span>{s.label}</span></li>)}{mode === "party" && <li><Volume2 size={12} aria-hidden="true" /><span>{sound ? "Game sound requested" : "No game sound"}</span></li>}</ul>
      <small>Preview booking · the restaurant has not been contacted, no table is held and nothing is charged.</small>
      <div className="fc-qb-actions">
        {mode === "party" ? <Link to="/watch-parties/$id" params={{ id: p.booking.eventId }} className="fc-disc-cta is-red">View your watch party</Link>
          : place?.mapsUrl ? <a className="fc-disc-cta is-red" href={place.mapsUrl} target="_blank" rel="noopener noreferrer">Get directions</a> : null}
        <Link to="/my-events" className="fc-disc-cta">See it in My Events</Link>
        <Link to="/where-to-watch" className="fc-disc-cta">Done</Link>
        <button type="button" className="fc-qb-again" onClick={restart}>Book another</button>
      </div>
    </div>
  </section>;

  return <section className="fc-disc fc-qb">
    <div className="fc-qb-modes" role="tablist" aria-label="What are you booking?">
      <button type="button" role="tab" aria-selected={mode === "party"} className={mode === "party" ? "is-on" : ""} onClick={() => switchMode("party")}><Tv size={15} aria-hidden="true" />Host a watch party</button>
      <button type="button" role="tab" aria-selected={mode === "table"} className={mode === "table" ? "is-on" : ""} onClick={() => switchMode("table")}><UtensilsCrossed size={15} aria-hidden="true" />Book a table</button>
    </div>
    <div className="fc-qb-bar" aria-hidden="true">{steps.slice(0, -1).map((s, i) => <i key={s} className={i <= at ? "is-on" : ""} />)}</div>
    <header className="fc-qb-head">
      {at > 0 && <button type="button" className="fc-qb-back" aria-label="Previous question" onClick={() => setStep(steps[at - 1]!)}><ChevronLeft size={17} /></button>}
      <div><h1>{TITLE[step][0]}</h1><p>{TITLE[step][1]}</p></div>
    </header>
    {!!summary.length && step !== "review" && <div className="fc-qb-picked" aria-label="Your picks so far">{summary.map(s => <button key={s.to} type="button" onClick={() => setStep(s.to)}>{s.icon}{s.label}</button>)}</div>}

    <div className="fc-qb-step" key={step}>
      {step === "place" && (venuesQ.isPending ? <div className="fc-qb-list" aria-hidden="true">{[0, 1, 2, 3].map(i => <span key={i} className="fc-w2w-skeleton fc-qb-skel" />)}</div>
        : !venues.length ? <p className="fc-disc-quiet">{venuesQ.data?.ok ? `No places found in ${city}.` : "Restaurant search isn't available right now. Please try again shortly."}</p>
        : <div className="fc-qb-list">{venues.map(({ venue, rank }) => <button key={venue.id} type="button" aria-pressed={place?.name === venue.name} className={`fc-qb-place${place?.name === venue.name ? " is-on" : ""}`} onClick={() => pick(() => setPlace({ name: venue.name, mapsUrl: venue.mapsUrl }))}>
            <span className="fc-qb-photo">{venue.photo ? <img src={venue.photo} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span aria-hidden="true">{venue.name.charAt(0)}</span>}</span>
            <span className="fc-qb-place-copy"><strong>{venue.name}</strong><small>{[rank ? `#${rank}` : null, venue.price, venue.kind].filter(Boolean).join(" • ")}</small></span>
            {venue.rating !== null && <em><Star size={10} fill="currentColor" aria-hidden="true" />{venue.rating.toFixed(1)}</em>}
          </button>)}</div>)}

      {step === "game" && <>
        <div className="fc-disc-search fc-qb-search"><Search size={16} aria-hidden="true" /><input type="search" aria-label="Search for a game by team or league" placeholder="Search a team or league" value={gameQuery} onChange={e => setGameQuery(e.target.value)} />{gameQuery && <button type="button" aria-label="Clear game search" onClick={() => setGameQuery("")}><X size={14} /></button>}</div>
        {games === null ? <p className="fc-disc-quiet">Loading games…</p> : !games.length ? <p className="fc-disc-quiet">{gameQuery.trim() ? `No upcoming game matches “${gameQuery.trim()}”.` : "No upcoming games in the scores feed right now."}</p>
          : <div className="fc-qb-list">{games.map(g => { const key = gameKey(g); return <button key={key} type="button" aria-pressed={game === key} className={`fc-qb-place${game === key ? " is-on" : ""}`} onClick={() => pick(() => setGame(key))}>
              <span className="fc-qb-logos">{g.home.logo && <img src={g.home.logo} alt="" />}{g.away.logo && <img src={g.away.logo} alt="" />}</span>
              <span className="fc-qb-place-copy"><strong>{matchupTitle(g)}</strong><small>{gameTimeET(g.date)}</small></span>
            </button>; })}</div>}
        <button type="button" className="fc-qb-skip" onClick={() => pick(() => setGame(null))}>{mode === "table" ? "Skip · no game" : "Pick the game later"}</button>
      </>}

      {step === "guests" && <div className="fc-qb-grid is-4">{GUEST_CHOICES[mode].map(n => <button key={n} type="button" aria-pressed={guests === n} className={`fc-qb-opt${guests === n ? " is-on" : ""}`} onClick={() => pick(() => setGuests(n))}><b>{n}</b><small>{n === 1 ? "person" : "people"}</small></button>)}</div>}

      {step === "day" && <div className="fc-qb-grid is-3">{days.map(d => <button key={d.key} type="button" aria-pressed={day === d.key} className={`fc-qb-opt${day === d.key ? " is-on" : ""}`} onClick={() => pick(() => { setDay(d.key); setTime(null); })}><b>{d.top}</b><small>{d.sub}</small></button>)}</div>}

      {step === "time" && (times.length ? <><div className="fc-qb-grid is-3">{times.map(m => <button key={m} type="button" aria-pressed={time === m} className={`fc-qb-opt is-time${time === m ? " is-on" : ""}`} onClick={() => pick(() => setTime(m))}><b>{slotLabel(m)}</b></button>)}</div><p className="fc-qb-note">These are the times you can ask for. Live table availability appears once restaurants connect.</p></>
        : <p className="fc-disc-quiet">No more times today. Go back and tap another day.</p>)}

      {step === "arrive" && <div className="fc-qb-grid is-3">{ARRIVALS.map(a => { const at = chosenGame ? arrivalTime(chosenGame.date, a.minutes) : null; return <button key={a.minutes} type="button" aria-pressed={early === a.minutes} className={`fc-qb-opt${early === a.minutes ? " is-on" : ""}`} onClick={() => pick(() => setEarly(a.minutes))}><b>{a.label}</b>{at && <small>{at}</small>}</button>; })}</div>}

      {step === "review" && <>
        <ul className="fc-qb-ticket">{summary.map(s => <li key={s.to}><button type="button" onClick={() => setStep(s.to)}>{s.icon}<span>{s.label}</span><i>Change</i></button></li>)}</ul>
        {mode === "party" && <button type="button" role="switch" aria-checked={sound} className={`fc-qb-toggle${sound ? " is-on" : ""}`} onClick={() => setSound(v => !v)}><Volume2 size={15} aria-hidden="true" /><span>Ask for game sound</span><i aria-hidden="true" /></button>}
        <button type="button" className="fc-qb-confirm" onClick={confirm}><Check size={17} aria-hidden="true" />Confirm</button>
        <p className="fc-qb-note"><CalendarDays size={12} aria-hidden="true" />Preview only: no restaurant is contacted and nothing is charged.</p>
      </>}
    </div>
  </section>;
}
