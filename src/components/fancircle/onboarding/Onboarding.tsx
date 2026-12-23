import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { ArrowLeft, Check, ChevronUp, Crown, Flame, Footprints, PartyPopper, Plus, Search, Star, Tv, UtensilsCrossed, X, type LucideIcon } from "lucide-react";
import { EVENT_OPTIONS, SPORT_OPTIONS } from "@/lib/fancircle/fanInterests";
import { SPORT_PHOTOS } from "@/lib/sportPhotos";
import { TEAM_PROFILES, teamById } from "@/lib/fancircle/teamCatalog";
import { spring, step as ease } from "@/lib/fancircle/ai/companionMotion";
import { callName } from "@/lib/fancircle/ai/names";
import { ballSize, domeAt, dragAt, findTeams, flip, FOUNTAIN, fountainAt, isDroplet, launches, offerCircles, teamLeagues } from "@/lib/fancircle/onboarding";
import collegeFootball from "@/assets/fancircle/teams/college-fb.jpg.asset.json";
import collegeBasketball from "@/assets/fancircle/teams/college-bb.jpg.asset.json";
import wnba from "@/assets/fancircle/teams/wnba.jpg.asset.json";
import { LocationControl } from "../LocationControl";
import type { Glass } from "./OnboardingGlass";

const OnboardingGlass = lazy(() => import("./OnboardingGlass"));
export type Choices = { sports: string[]; events: string[]; teams: string[]; circles: string[]; ledBy: string | null };
type Phase = "rest" | "meet" | "steps" | "done" | "gone";

const PHOTO: Record<string, string | undefined> = { cfb: collegeFootball.url, nfl: SPORT_PHOTOS["football"], nba: SPORT_PHOTOS["basketball"], cbb: collegeBasketball.url, wnba: wnba.url, mlb: SPORT_PHOTOS["baseball"], nhl: SPORT_PHOTOS["hockey"], soccer: SPORT_PHOTOS["soccer"], tennis: SPORT_PHOTOS["tennis"], golf: SPORT_PHOTOS["golf"], mma: SPORT_PHOTOS["combat"] };
const GROUP_PHOTO: Record<string, string | undefined> = { "football-fans": SPORT_PHOTOS["football"], basketball: SPORT_PHOTOS["basketball"] };
const KIND: Record<string, LucideIcon> = { "watch-parties": Tv, tailgates: Flame, meetups: PartyPopper, active: Footprints, athletes: Crown, restaurants: UtensilsCrossed };
const STEPS = [
  { title: "What do you love to watch?", hint: "Pick as many as you like. Your feed is built around these." },
  { title: "Who’s your team?", hint: "Your first pick is your #1. Your companion wears its colors." },
  { title: "Join your circles", hint: "Fans to talk to, plan with and watch with. Joining is free." },
  { title: "Your kind of game day", hint: "We’ll show you these first." },
] as const;
type Pic = { src: string; logo: boolean };
const teamPic = (id: string): Pic[] => { const t = teamById(id); return t?.logo ? [{ src: t.logo, logo: true }] : []; };
const OPENERS: Pic[] = ["Chicago Bulls", "Dallas Cowboys", "Los Angeles Lakers", "New York Yankees", "Boston Celtics", "Kansas City Chiefs", "Golden State Warriors", "Chicago Cubs", "New York Rangers", "Philadelphia Eagles", "Miami Heat", "Baylor Bears"].flatMap(n => teamPic(TEAM_PROFILES.find(t => t.name === n)?.id ?? "")).flatMap((p, i) => { const photo = Object.values(PHOTO)[i]; return photo && i % 2 === 0 ? [p, { src: photo, logo: false }] : [p]; });

function Orb({ pic, children }: { pic?: Pic | undefined; children?: ReactNode }) { return <span className="fc-ob-orb" data-logo={pic?.logo || undefined}>{pic && <img src={pic.src} alt="" loading="lazy" draggable={false} />}{children}</span>; }

export function Onboarding({ first, start, city, onKeep, onDone }: { first: boolean; start: Choices; city: string; onKeep: (c: Choices) => void; onDone: (c: Choices) => void }) {
  const [phase, setPhase] = useState<Phase>(first ? "rest" : "steps"), [at, setAt] = useState(0);
  const [sports, setSports] = useState(start.sports), [teams, setTeams] = useState(start.teams), [circles, setCircles] = useState(start.circles.filter(id => !start.teams.includes(id.replace("fan-circle-", "")))), [events, setEvents] = useState(start.events);
  const [query, setQuery] = useState(""), [league, setLeague] = useState("");
  const calm = useMemo(() => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches, []);
  const root = useRef<HTMLDivElement>(null), slot = useRef<HTMLElement>(null), dome = useRef<HTMLSpanElement>(null), rain = useRef<HTMLDivElement>(null), title = useRef<HTMLHeadingElement>(null);
  const now = useRef<Phase>(phase); now.current = phase;
  const glass = useRef<Glass>({ x: 0, y: 0, r: 0, stretch: 1, speed: 0, glow: .5, awake: 0, team: null, drawn: false }).current;
  const drag = useRef({ on: false, from: 0, pull: 0, speed: 0, last: 0, time: 0, wheel: 0 }), gulp = useRef(0);

  const teamCircles = teams.map(id => `fan-circle-${id}`), leagues = teamLeagues(sports), shownLeague = leagues.includes(league) ? league : leagues[0] ?? "", offers = useMemo(() => offerCircles(teams, sports, city), [teams, sports, city]);
  const choices: Choices = { sports, events, teams, circles, ledBy: start.ledBy }, joined = new Set([...teamCircles, ...circles]).size;
  const picks = useMemo(() => { const mine = [...teams.flatMap(teamPic), ...sports.flatMap(id => PHOTO[id] ? [{ src: PHOTO[id]!, logo: false }] : [])]; return phase === "done" && mine.length ? mine : OPENERS; }, [phase, teams, sports]);

  // One loop moves everything: the glass, the drawn dome that stands in for it, and the fountain.
  useEffect(() => {
    const host = root.current; if (!host || typeof requestAnimationFrame !== "function") return;
    let frame = 0, before = 0, seen: Phase | null = null, opened = 0, size = { w: host.clientWidth || 372, h: host.clientHeight || 760 }; const s = { x: spring(size.w / 2), y: spring(size.h * 1.4), r: spring(domeAt(size).r), stretch: spring(1) };
    if (now.current === "rest") { const d = domeAt(size); s.y.x = calm ? d.y : d.y + d.r * .8; s.r.x = d.r; } else s.r.x = 24;
    const watch = typeof ResizeObserver === "function" ? new ResizeObserver(() => { size = { w: host.clientWidth, h: host.clientHeight }; }) : null; watch?.observe(host);
    const tick = (time: number) => {
      frame = requestAnimationFrame(tick); const dt = Math.min(.1, before ? (time - before) / 1000 : .016), clock = time / 1000, ph = now.current; before = time;
      if (seen !== ph) { if (ph === "meet" || ph === "done") opened = clock + (seen === null || calm ? 0 : ph === "meet" ? .62 : .5); seen = ph; }
      let goal = domeAt(size), k = 70, z = .8;
      if (ph === "rest") { if (drag.current.on) { goal = dragAt(size, drag.current.pull); k = 620; z = 1; } else goal = { ...goal, y: goal.y + (calm ? 0 : Math.sin(clock * 1.5) * 5) }; }
      else if (ph === "gone") { goal = { x: size.w / 2, y: size.h * .45, r: size.h * 1.05 }; k = 46; z = 1; }
      else if (slot.current) { const a = slot.current.getBoundingClientRect(), b = host.getBoundingClientRect(), fit = host.clientWidth / (b.width || 1); goal = { x: (a.left - b.left + a.width / 2) * fit, y: (a.top - b.top + a.height / 2) * fit, r: a.width / 2 * fit }; k = 88; z = .7; }
      if (gulp.current > 0) { s.r.v += goal.r * 7 * gulp.current; gulp.current = 0; glass.glow = 1; }
      if (calm) { s.x.x = goal.x; s.y.x = goal.y; s.r.x = goal.r; } else { ease(s.x, goal.x, k, z, dt); ease(s.y, goal.y, k, z, dt); ease(s.r, goal.r, ph === "rest" ? k : ph === "gone" ? 30 : 74, ph === "meet" ? .74 : .82, dt); }
      ease(s.stretch, calm ? 1 : 1 + Math.min(.24, Math.abs(s.y.v) / 5200), 190, .42, dt);
      glass.x = s.x.x; glass.y = s.y.x; glass.r = Math.max(6, s.r.x); glass.stretch = s.stretch.x; glass.speed = Math.abs(s.y.v); glass.glow += ((ph === "rest" ? .5 + Math.sin(clock * 1.5) * .22 : .6) - glass.glow) * Math.min(1, dt * 3); glass.awake = ph === "done" || ph === "gone" ? 1 : 0;
      const d = dome.current; if (d) { d.style.transform = `translate3d(${glass.x - 150}px,${glass.y - 150}px,0) scale(${glass.r / 150})`; d.style.opacity = glass.drawn ? "0" : "1"; }
      host.style.setProperty("--pull", ph === "rest" ? String(Math.max(0, Math.min(1, drag.current.on ? drag.current.pull / (size.h * .3) : 0))) : "1");
      const balls = rain.current?.children; if (balls && (ph === "meet" || ph === "done")) for (let i = 0; i < balls.length; i++) { const f = fountainAt(i, clock - opened, glass, size, calm), el = balls[i] as HTMLElement; el.style.transform = `translate3d(${f.x.toFixed(1)}px,${f.y.toFixed(1)}px,0) translate(-50%,-50%) rotate(${f.turn.toFixed(1)}deg) scale(${f.s.toFixed(3)})`; el.style.opacity = f.o.toFixed(2); }
    };
    frame = requestAnimationFrame(tick); return () => { cancelAnimationFrame(frame); watch?.disconnect(); };
  }, [calm, glass]);

  const launch = () => { if (now.current !== "rest") return; drag.current.on = false; navigator.vibrate?.(12); setPhase("meet"); };
  const down = (e: PointerEvent) => { if (phase !== "rest") return; const d = drag.current; d.on = true; d.from = d.last = e.clientY; d.pull = d.speed = 0; d.time = e.timeStamp; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* Still drags without it. */ } };
  const moved = (e: PointerEvent) => { const d = drag.current; if (!d.on) return; const dt = Math.max(1, e.timeStamp - d.time); d.speed = d.speed * .6 + ((d.last - e.clientY) / dt) * .4; d.last = e.clientY; d.time = e.timeStamp; d.pull = d.from - e.clientY; if (d.pull > (root.current?.clientHeight ?? 760) * .5) launch(); };
  const up = (e: PointerEvent) => { const d = drag.current; if (!d.on) return; d.on = false; const tap = Math.abs(d.pull) < 6 && e.type === "pointerup"; if (launches(d.pull, d.speed, root.current?.clientHeight ?? 760) || (tap && e.clientY > glassTop())) launch(); };
  const glassTop = () => (root.current?.getBoundingClientRect().top ?? 0) + glass.y - glass.r;
  // The new screen's heading takes focus, so keyboards and screen readers follow along.
  useEffect(() => { title.current?.focus({ preventScroll: true }); }, [phase, at]);

  /** What was just picked drops into the glass. */
  const absorb = (e: MouseEvent<HTMLElement>) => {
    navigator.vibrate?.(8); const host = root.current, orb = e.currentTarget.querySelector<HTMLElement>(".fc-ob-orb, .fc-ob-thumb"); if (!host || !orb || calm || typeof orb.animate !== "function") return;
    const a = orb.getBoundingClientRect(), b = host.getBoundingClientRect(), fit = host.clientWidth / (b.width || 1), x = (a.left - b.left) * fit, y = (a.top - b.top) * fit, w = a.width * fit, copy = orb.cloneNode(true) as HTMLElement;
    copy.classList.add("fc-ob-flying"); copy.style.width = copy.style.height = `${w}px`; host.append(copy); const tx = glass.x - w / 2, ty = glass.y - w / 2;
    const flight = copy.animate([{ transform: `translate(${x}px,${y}px) scale(1)`, opacity: 1 }, { transform: `translate(${(x + tx) / 2 + (x > tx ? 26 : -26)}px,${(y + ty) / 2 - 30}px) scale(.72)`, opacity: 1, offset: .5 }, { transform: `translate(${tx}px,${ty}px) scale(.16)`, opacity: .5 }], { duration: 520, easing: "cubic-bezier(.5,0,.3,1)" });
    const land = () => { copy.remove(); gulp.current = 1; }; flight.onfinish = land; flight.oncancel = () => copy.remove();
  };
  const toggle = (e: MouseEvent<HTMLElement>, list: string[], id: string, set: (v: string[]) => void) => { if (!list.includes(id)) absorb(e); set(flip(list, id)); };

  const leave = () => { onKeep(choices); if (calm || !first) { onDone(choices); return; } setPhase("gone"); window.setTimeout(() => onDone(choices), 620); };
  const next = () => { if (at < STEPS.length - 1) { setQuery(""); setAt(at + 1); } else { glass.team = teams[0] ?? null; onKeep(choices); setPhase("done"); } };
  const back = () => { setQuery(""); if (at > 0) setAt(at - 1); else if (first) setPhase("meet"); else onDone(start); };
  const current = STEPS[at] ?? STEPS[0], delay = (i: number) => ({ "--i": Math.min(i, 14) }) as CSSProperties;
  const cta = at === 0 ? "Next" : at === 1 ? (teams.length ? "Next" : "I’ll pick later") : at === 2 ? (joined ? `Join ${joined} ${joined === 1 ? "circle" : "circles"}` : "Not now") : "Finish";
  const summary = [teams.length && `${teams.length} ${teams.length === 1 ? "team" : "teams"}`, joined && `${joined} ${joined === 1 ? "circle" : "circles"}`, sports.length && `${sports.length} ${sports.length === 1 ? "sport" : "sports"}`].filter(Boolean).join(" · ");

  return <div ref={root} className="fc-ob" data-phase={phase} role="dialog" aria-modal="true" aria-label="Set up FanCircle" onPointerDown={down} onPointerMove={moved} onPointerUp={up} onPointerCancel={up} onWheel={e => { if (phase !== "rest") return; drag.current.wheel = Math.max(0, drag.current.wheel + e.deltaY); if (drag.current.wheel > 90) launch(); }}>
    <div ref={rain} className="fc-ob-rain" aria-hidden="true">{Array.from({ length: FOUNTAIN }, (_, i) => { const small = isDroplet(i), pic = small ? undefined : picks[i % picks.length]; return <span key={i} className="fc-ob-ball" style={{ width: ballSize(i), height: ballSize(i), zIndex: Math.round(ballSize(i)) }}><Orb pic={pic} /></span>; })}</div>
    <span ref={dome} className="fc-ob-dome" aria-hidden="true" />
    <div className="fc-ob-glass" aria-hidden="true"><Suspense fallback={null}><OnboardingGlass glass={glass} calm={calm} /></Suspense></div>

    {phase === "rest" && <div className="fc-ob-open"><h1 ref={title} tabIndex={-1}>Game day is better together.</h1><button type="button" onClick={launch}><ChevronUp aria-hidden="true" />Swipe up to enter</button></div>}

    {phase === "meet" && <div className="fc-ob-meet">
      <button type="button" className="fc-ob-plus" onClick={() => setPhase("steps")} aria-label="Make it yours" tabIndex={-1}><i ref={slot as never} /><Plus aria-hidden="true" /></button>
      <h1 ref={title} tabIndex={-1}><span>Meet FanCircle.</span><span>Your teams. Your people.</span><span>Every game.</span></h1>
      <div className="fc-ob-doors"><button type="button" className="fc-ob-main" onClick={() => setPhase("steps")}>Make it yours</button><button type="button" className="fc-ob-second" onClick={leave}>Look around first</button></div>
    </div>}

    {phase === "steps" && <div className="fc-ob-steps">
      <header><button type="button" className="fc-ob-round" onClick={back} aria-label={at === 0 && !first ? "Close" : "Back"}>{at === 0 && !first ? <X /> : <ArrowLeft />}</button><i ref={slot as never} className="fc-ob-seat" /><button type="button" className="fc-ob-skip" onClick={leave}>{first ? "Skip" : "Save"}</button></header>
      <div className="fc-ob-dots" role="img" aria-label={`Step ${at + 1} of ${STEPS.length}`}>{STEPS.map((_, i) => <i key={i} data-on={i <= at || undefined} />)}</div>
      <div className="fc-ob-step" key={at}>
        <h1 ref={title} tabIndex={-1}>{current.title}</h1><p>{current.hint}</p>
        {at === 1 && <><label className="fc-ob-find"><Search aria-hidden="true" /><input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search teams or cities" aria-label="Search teams or cities" /></label>
          {!query.trim() && leagues.length > 1 && <div className="fc-ob-tabs" role="group" aria-label="League">{leagues.map(l => <button key={l} type="button" aria-pressed={l === shownLeague} onClick={() => setLeague(l)}>{l}</button>)}</div>}</>}
        <div className="fc-ob-scroll" key={at === 1 ? shownLeague : at}>
          {at === 0 && <div className="fc-ob-grid" role="group" aria-label={current.title}>{SPORT_OPTIONS.map((o, i) => <button key={o.id} type="button" style={delay(i)} aria-pressed={sports.includes(o.id)} onClick={e => toggle(e, sports, o.id, setSports)}><Orb pic={PHOTO[o.id] ? { src: PHOTO[o.id]!, logo: false } : undefined}><Check className="fc-ob-tick" aria-hidden="true" /></Orb><span>{o.label}</span></button>)}</div>}
          {at === 1 && (() => { const list = findTeams(query, shownLeague, start.teams); return list.length ? <div className="fc-ob-grid" role="group" aria-label={current.title}>{list.map((o, i) => { const lead = teams[0] === o.id; return <button key={o.id} type="button" style={delay(i)} aria-pressed={teams.includes(o.id)} aria-label={`${o.name}${lead ? ", your number one" : ""}`} onClick={e => toggle(e, teams, o.id, setTeams)}><Orb pic={o.logo ? { src: o.logo, logo: true } : undefined}>{lead ? <Star className="fc-ob-tick" aria-hidden="true" /> : <Check className="fc-ob-tick" aria-hidden="true" />}</Orb><span>{callName(o.name)}</span></button>; })}</div> : <p className="fc-ob-none">No team matches that. Try a city or a nickname.</p>; })()}
          {at === 2 && <ul className="fc-ob-circles">{offers.map(({ circle, why }, i) => { const team = circle.id.startsWith("fan-circle-") ? teamById(circle.id.slice(11)) : null, on = team ? teams.includes(team.id) : circles.includes(circle.id), pic = team?.logo ?? GROUP_PHOTO[circle.id] ?? circle.image; return <li key={circle.id} style={delay(i)}><button type="button" aria-pressed={on} onClick={e => team ? toggle(e, teams, team.id, setTeams) : toggle(e, circles, circle.id, setCircles)}><span className="fc-ob-thumb" data-logo={team?.logo ? true : undefined}><img src={pic} alt="" loading="lazy" /></span><span><strong>{circle.name}</strong><small>{why}</small></span><em>{on ? <><Check aria-hidden="true" />Joined</> : "Join"}</em></button></li>; })}</ul>}
          {at === 3 && <><ul className="fc-ob-kinds">{EVENT_OPTIONS.map((o, i) => { const Icon = KIND[o.id] ?? Tv; return <li key={o.id} style={delay(i)}><button type="button" aria-pressed={events.includes(o.id)} onClick={() => { navigator.vibrate?.(8); if (!events.includes(o.id)) gulp.current = .7; setEvents(flip(events, o.id)); }}><Icon aria-hidden="true" /><span>{o.label}</span></button></li>; })}</ul><div className="fc-ob-place" style={delay(6)}><LocationControl /></div></>}
        </div>
      </div>
      <footer><button type="button" className="fc-ob-main" disabled={at === 0 && !sports.length} onClick={next}>{cta}</button><small>{at === 0 && !sports.length ? "Pick at least one, or skip to see everything." : "Saved on this device. Change it anytime in Profile."}</small></footer>
    </div>}

    {(phase === "done" || phase === "gone") && <div className="fc-ob-meet fc-ob-end"><i ref={slot as never} className="fc-ob-wake" /><h1 ref={title} tabIndex={-1}><span>You’re in.</span><span>{teams[0] ? `Let’s go, ${callName(teamById(teams[0])?.name ?? "")}.` : "Let’s find your people."}</span></h1>{summary && <p>{summary}</p>}<div className="fc-ob-doors"><button type="button" className="fc-ob-main" onClick={leave}>Enter FanCircle</button></div></div>}
  </div>;
}
