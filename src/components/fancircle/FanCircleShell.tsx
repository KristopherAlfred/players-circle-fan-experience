import { useGlassTilt } from "./glassTilt";
import { useFanTheme } from "@/lib/fancircle/theme";
import { useState, useCallback, useEffect, useLayoutEffect, useSyncExternalStore, useRef, type MouseEvent, type ReactNode } from "react";
import { Link, useNavigate, useRouter, useRouterState } from "@tanstack/react-router";
import { stepsBack, trackVisit, type PageVisit } from "@/lib/fancircle/backStack";
import { ArrowLeft, Bell, Compass, Home, Search, UserRound, Users, Crown, X, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import logo from "@/assets/fancircle/fancircle-logo.png.asset.json";
import { TEAM_PROFILES } from "@/lib/fancircle/teamCatalog";
import { PREVIEW_CIRCLES } from "@/lib/fancircle/previewFixtures";
import { useFanCirclePreview } from "./PreviewContext";
import { ExclusiveAccessProvider } from "./ExclusiveAccess";

import { LandingVideoBackground } from "./LandingVideoBackground";
import { FanWelcome } from "./FanWelcome";
import { VideoIntroSplash } from "./cinematic/VideoIntroSplash";
import { isIntroEntryActive, subscribeIntroEntry } from "@/lib/fancircle/introVideoPlayer";

const nav = [{ label: "Home", to: "/feed", icon: Home }, { label: "Discover", to: "/discover", icon: Compass }, { label: "Circles", to: "/circles", icon: Users }, { label: "Players", to: "/player-circle", icon: Crown }, { label: "Profile", to: "/profile", icon: UserRound }] as const;
function Nav({ bottom = false, compact = false, active = -1 }: { bottom?: boolean; compact?: boolean; active?: number }) {
  return <nav className={bottom ? "fc-bottom-nav" : "fc-side-nav"} aria-label={bottom ? "Mobile navigation" : "Main navigation"} data-compact={bottom && compact ? "true" : undefined} style={bottom ? { ["--nav-i" as string]: Math.max(0, active) } : undefined}>
    {bottom && <i className="fc-nav-lens" data-on={active >= 0 ? "true" : undefined} aria-hidden="true" />}
    {nav.map(item => <Link key={item.to} to={item.to} activeOptions={{ exact: item.to === "/feed" }} activeProps={{ className: "fc-nav-active" }}><item.icon /><span>{item.label}</span></Link>)}
  </nav>;
}
export function FanCircleShell({ children }: { children: ReactNode }) {
  const [intro, setIntro] = useState(true);
  const finishIntro = useCallback(() => setIntro(false), []);
  const [search, setSearch] = useState(false); const [query, setQuery] = useState(""); const p = useFanCirclePreview();
  const landing = useRouterState({ select: state => state.location.pathname === "/" });
  const pathname = useRouterState({ select: state => state.location.pathname });
  const routeLoading = useRouterState({ select: state => state.isLoading });
  // The page on screen. The address changes the moment a link is tapped, but the old page stays put until the new one is ready, so everything visible follows this.
  const shown = useRouterState({ select: state => { const path = state.matches[state.matches.length - 1]?.pathname ?? state.location.pathname; return path.length > 1 ? path.replace(/\/$/, "") : path; } });
  const isTab = nav.some(item => item.to === shown);
  const router = useRouter();
  useEffect(() => { const warm = () => { for (const item of nav) void router.preloadRoute({ to: item.to }).catch(() => undefined); }; const id = window.setTimeout(warm, 1200); return () => window.clearTimeout(id); }, [router]);
  // Back returns to the previous page in one tap (tab changes on this page are skipped) without reloading; a page opened directly returns to the feed.
  const historyIndex = useRouterState({ select: state => Number((state.location as { state?: { __TSR_index?: number } }).state?.__TSR_index ?? 0) });
  const navigate = useNavigate();
  const visits = useRef<PageVisit[]>([]);
  visits.current = trackVisit(visits.current, pathname, historyIndex);
  const goBack = () => { const steps = stepsBack(visits.current, historyIndex); if (steps === null) void navigate({ to: "/feed", replace: true }); else window.history.go(steps); };
  // Each page remembers how far it was scrolled: going back returns to that spot, opening a page starts at the top.
  const scrollArea = useRef<HTMLDivElement>(null);
  const lastScrollPath = useRef<string | null>(null);
  const lastIndex = useRef(historyIndex);
  const positions = useRef(new Map<string, number>());
  // The tab bar shrinks to icons while the fan scrolls down and opens again on the way back up or at the top.
  const [navCompact, setNavCompact] = useState(false);
  const lastTop = useRef(0);
  useEffect(() => { setNavCompact(false); lastTop.current = 0; }, [shown]);
  const rememberScroll = () => {
    const el = scrollArea.current; if (!el) return;
    if (lastScrollPath.current === shown) positions.current.set(shown, el.scrollTop);
    const top = el.scrollTop, moved = top - lastTop.current;
    if (top < 40 || top + el.clientHeight > el.scrollHeight - 24) { setNavCompact(false); lastTop.current = top; }
    else if (Math.abs(moved) > 10) { setNavCompact(moved > 0); lastTop.current = top; }
  };
  // Runs before the new page is painted, so it never shows for a moment at the previous page's scroll position.
  useLayoutEffect(() => {
    if (lastScrollPath.current === shown) return;
    const target = historyIndex < lastIndex.current ? positions.current.get(shown) ?? 0 : 0;
    lastScrollPath.current = shown; lastIndex.current = historyIndex;
    let tries = 0; let frame = 0; let interrupted = false;
    const el = scrollArea.current;
    const stop = () => { interrupted = true; cancelAnimationFrame(frame); };
    el?.addEventListener("wheel", stop, { passive: true });
    el?.addEventListener("pointerdown", stop, { passive: true });
    // The page may still be filling in, so keep trying briefly until the saved spot is reachable.
    const apply = () => { if (!el || interrupted) return; el.scrollTop = target; if (target > 0 && Math.abs(el.scrollTop - target) > 2 && tries++ < 90) frame = requestAnimationFrame(apply); };
    apply();
    return () => { cancelAnimationFrame(frame); el?.removeEventListener("wheel", stop); el?.removeEventListener("pointerdown", stop); };
  }, [shown, historyIndex]);
  useEffect(() => { if (!routeLoading && pathname === shown && lastScrollPath.current === shown) lastIndex.current = historyIndex; }, [historyIndex, pathname, shown, routeLoading]);
  // A tab tap may swap a long section for a short one; hold the page tall enough that the tab row stays where the fan tapped it.
  const holdPlace = (event: MouseEvent<HTMLDivElement>) => {
    const el = scrollArea.current; const main = el?.querySelector<HTMLElement>(":scope > .fc-main");
    if (!el || !main || !(event.target instanceof Element) || !event.target.closest('[role="tablist"]')) return;
    main.style.minHeight = `${Math.max(0, el.scrollTop + el.clientHeight - (el.scrollHeight - main.offsetHeight))}px`;
  };
  useEffect(() => { if (landing) setIntro(true); }, [landing]);
  const entering = useSyncExternalStore(subscribeIntroEntry, isIntroEntryActive, () => false);
  const [theme] = useFanTheme();
  useGlassTilt();
  return <><div className="fc-device-stage"><div className="fan-iphone-frame fc-device-frame"><div className="fan-iphone-screen fc-device-screen">{landing && <LandingVideoBackground />}<VideoIntroSplash enabled={entering || (intro && !landing)} onComplete={finishIntro} /><div className="fan-iphone-island fc-device-island" aria-hidden="true" /><ExclusiveAccessProvider><div className={`fc-app${landing ? " fc-app-landing" : ""}${theme === "light" && !landing ? " fc-theme-light" : ""}`}><header className="fc-header"><Link to="/" aria-label="FanCircle home"><img src={logo.url} alt="FanCircle" />{shown !== "/feed" && <span>by PlayersTV</span>}</Link>{isTab ? <Link to="/profile" className="fc-header-profile" aria-label="Your profile"><span className="fc-header-avatar"><img src={p.profile.avatar} alt="" /></span></Link> : <button type="button" className="fc-header-profile fc-header-back" aria-label="Go back" onClick={goBack}><ArrowLeft /></button>}<div><Button variant="ghost" size="icon" aria-label="Notifications" title="Notifications" onClick={() => p.setNotice("No live notifications yet. Account connection is pending.")}><Bell /><i className="fc-header-dot" aria-hidden="true" /></Button><Button variant="ghost" size="icon" aria-label="Search FanCircle" title="Search" onClick={() => setSearch(!search)}><Search /></Button></div></header>{search && <section className="fc-search"><div><Search /><input autoFocus aria-label="Search fans, teams and circles" placeholder="Search fans, teams and circles" value={query} onChange={e => setQuery(e.target.value)} /><Button variant="ghost" size="icon" aria-label="Close search" onClick={() => setSearch(false)}><X /></Button></div>{query && <ul>{TEAM_PROFILES.filter(t => `${t.name} ${t.place}`.toLowerCase().includes(query.toLowerCase())).slice(0, 6).map(t => <li key={t.id}><Link to="/teams/$id" params={{ id: t.id }} onClick={() => setSearch(false)}>{t.name} · {t.league}</Link></li>)}{PREVIEW_CIRCLES.filter(c => c.name.toLowerCase().includes(query.toLowerCase())).map(c => <li key={c.id}><Link to="/circles/$id" params={{ id: c.id }} onClick={() => setSearch(false)}>{c.name}</Link></li>)}{query.toLowerCase().includes("maya") && <li><Link to="/profiles/$handle" params={{ handle: "mayaj" }} onClick={() => setSearch(false)}>Maya Johnson · sample profile</Link></li>}</ul>}</section>}<div className="fc-layout" ref={scrollArea} onScroll={rememberScroll} onClickCapture={holdPlace}><aside className="fc-left"><Nav /><div className="fc-side-premium"><Crown /><strong>Closer to the game.</strong><p>Player Circle Premium</p><Button asChild><Link to="/player-circle/experience">Enter Player Circle<ArrowUpRight /></Link></Button><small>Membership · Coming Soon</small></div><p className="fc-side-foot">FanCircle by PlayersTV<br />The game brings us together.</p></aside><main className="fc-main" key={shown}>{children}</main><aside className="fc-right"><h3>Find your people</h3>{PREVIEW_CIRCLES.map(c => <Link key={c.id} className="fc-side-circle" to="/circles/$id" params={{ id: c.id }}><img src={c.image} alt="" /><div><strong>{c.name}</strong><small>{c.category}</small></div><ArrowUpRight size={16} /></Link>)}<div className="fc-right-divider" /><p className="fc-eyebrow">THE NEXT GAME DAY</p><h3>Your team. Your city.<br />Your circle.</h3><p className="fc-muted">Public fan meetups and community watch parties.</p><Button variant="outline" asChild><Link to="/discover">Explore Discover<Compass /></Link></Button><small className="fc-fixture-label">Sample communities · not live records</small></aside></div><Nav bottom compact={navCompact} active={nav.findIndex(item => item.to === shown)} /><FanWelcome ready={!landing && !entering && !intro} />{p.notice && <div className="fc-notice" role="status"><span>{p.notice}</span><Button variant="ghost" size="icon" aria-label="Dismiss notice" onClick={() => p.setNotice("")}><X /></Button></div>}</div></ExclusiveAccessProvider><div className="fan-iphone-home-indicator fc-device-indicator" aria-hidden="true" /></div></div></div></>;
}