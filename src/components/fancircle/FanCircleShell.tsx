import { useFanTheme } from "@/lib/fancircle/theme";
import { useState, useCallback, useEffect, useSyncExternalStore, useRef, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowLeft, Bell, Compass, Home, Search, UserRound, Users, Crown, X, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import logo from "@/assets/fancircle/fancircle-logo.png.asset.json";
import { TEAM_PROFILES } from "@/lib/fancircle/teamCatalog";
import { PREVIEW_CIRCLES } from "@/lib/fancircle/previewFixtures";
import { useFanCirclePreview } from "./PreviewContext";
import { ExclusiveAccessProvider } from "./ExclusiveAccess";

import { LandingVideoBackground } from "./LandingVideoBackground";
import { VideoIntroSplash } from "./cinematic/VideoIntroSplash";
import { isIntroEntryActive, subscribeIntroEntry } from "@/lib/fancircle/introVideoPlayer";

const nav = [{ label: "Feed", to: "/feed", icon: Home }, { label: "Discover", to: "/discover", icon: Compass }, { label: "Circles", to: "/circles", icon: Users }, { label: "Players Circle", to: "/player-circle", icon: Crown }, { label: "Profile", to: "/profile", icon: UserRound }] as const;
function Nav({ bottom = false }: { bottom?: boolean }) { return <nav className={bottom ? "fc-bottom-nav" : "fc-side-nav"} aria-label={bottom ? "Mobile navigation" : "Main navigation"}>{nav.map(item => <Link key={item.to} to={item.to} activeOptions={{ exact: item.to === "/feed" }} activeProps={{ className: "fc-nav-active" }}><item.icon /><span>{item.label}</span></Link>)}</nav>; }
export function FanCircleShell({ children }: { children: ReactNode }) {
  const [intro, setIntro] = useState(true);
  const finishIntro = useCallback(() => setIntro(false), []);
  const [search, setSearch] = useState(false); const [query, setQuery] = useState(""); const p = useFanCirclePreview();
  const landing = useRouterState({ select: state => state.location.pathname === "/" });
  const pathname = useRouterState({ select: state => state.location.pathname });
  const routeLoading = useRouterState({ select: state => state.isLoading });
  const isTab = nav.some(item => item.to === pathname);
  // Step back through in-app history; a page opened directly has nowhere to go back to, so it returns to the feed.
  const goBack = () => { if (Number(window.history.state?.__TSR_index ?? 0) > 0) window.history.back(); else window.location.assign("/feed"); };
  const scrollArea = useRef<HTMLDivElement>(null);
  const lastScrollPath = useRef<string | null>(null);
  useEffect(() => {
    if (routeLoading || lastScrollPath.current === pathname) return;
    lastScrollPath.current = pathname;
    const frame = requestAnimationFrame(() => { if (scrollArea.current) scrollArea.current.scrollTop = 0; });
    return () => cancelAnimationFrame(frame);
  }, [pathname, routeLoading]);
  useEffect(() => { if (landing) setIntro(true); }, [landing]);
  const entering = useSyncExternalStore(subscribeIntroEntry, isIntroEntryActive, () => false);
  const [theme] = useFanTheme();
  return <><div className="fc-device-stage"><div className="fan-iphone-frame fc-device-frame"><div className="fan-iphone-screen fc-device-screen">{landing && <LandingVideoBackground />}{(entering || (intro && !landing)) && <VideoIntroSplash onComplete={finishIntro} />}<div className="fan-iphone-island fc-device-island" aria-hidden="true" /><ExclusiveAccessProvider><div className={`fc-app${landing ? " fc-app-landing" : ""}${theme === "light" && !landing ? " fc-theme-light" : ""}`}><header className="fc-header"><Link to="/" aria-label="FanCircle home"><img src={logo.url} alt="FanCircle" /><span>by PlayersTV</span></Link>{isTab ? <Link to="/profile" className="fc-header-profile" aria-label="Your profile"><span className="fc-header-avatar"><img src={p.profile.avatar} alt="" /></span></Link> : <button type="button" className="fc-header-profile fc-header-back" aria-label="Go back" onClick={goBack}><ArrowLeft /></button>}<div><Button variant="ghost" size="icon" aria-label="Notifications" title="Notifications" onClick={() => p.setNotice("No live notifications yet. Account connection is pending.")}><Bell /></Button><Button variant="ghost" size="icon" aria-label="Search FanCircle" title="Search" onClick={() => setSearch(!search)}><Search /></Button></div></header>{search && <section className="fc-search"><div><Search /><input autoFocus aria-label="Search fans, teams and circles" placeholder="Search fans, teams and circles" value={query} onChange={e => setQuery(e.target.value)} /><Button variant="ghost" size="icon" aria-label="Close search" onClick={() => setSearch(false)}><X /></Button></div>{query && <ul>{TEAM_PROFILES.filter(t => `${t.name} ${t.place}`.toLowerCase().includes(query.toLowerCase())).slice(0, 6).map(t => <li key={t.id}><Link to="/teams/$id" params={{ id: t.id }} onClick={() => setSearch(false)}>{t.name} · {t.league}</Link></li>)}{PREVIEW_CIRCLES.filter(c => c.name.toLowerCase().includes(query.toLowerCase())).map(c => <li key={c.id}><Link to="/circles/$id" params={{ id: c.id }} onClick={() => setSearch(false)}>{c.name}</Link></li>)}{query.toLowerCase().includes("maya") && <li><Link to="/profiles/$handle" params={{ handle: "mayaj" }} onClick={() => setSearch(false)}>Maya Johnson · sample profile</Link></li>}</ul>}</section>}<div className="fc-layout" ref={scrollArea}><aside className="fc-left"><Nav /><div className="fc-side-premium"><Crown /><strong>Closer to the game.</strong><p>Player Circle Premium</p><Button asChild><Link to="/player-circle/experience">Enter Player Circle<ArrowUpRight /></Link></Button><small>Membership · Coming Soon</small></div><p className="fc-side-foot">FanCircle by PlayersTV<br />The game brings us together.</p></aside><main className="fc-main" key={pathname}>{children}</main><aside className="fc-right"><h3>Find your people</h3>{PREVIEW_CIRCLES.map(c => <Link key={c.id} className="fc-side-circle" to="/circles/$id" params={{ id: c.id }}><img src={c.image} alt="" /><div><strong>{c.name}</strong><small>{c.category}</small></div><ArrowUpRight size={16} /></Link>)}<div className="fc-right-divider" /><p className="fc-eyebrow">THE NEXT GAME DAY</p><h3>Your team. Your city.<br />Your circle.</h3><p className="fc-muted">Public fan meetups and community watch parties.</p><Button variant="outline" asChild><Link to="/discover">Explore Discover<Compass /></Link></Button><small className="fc-fixture-label">Sample communities · not live records</small></aside></div><Nav bottom />{p.notice && <div className="fc-notice" role="status"><span>{p.notice}</span><Button variant="ghost" size="icon" aria-label="Dismiss notice" onClick={() => p.setNotice("")}><X /></Button></div>}</div></ExclusiveAccessProvider><div className="fan-iphone-home-indicator fc-device-indicator" aria-hidden="true" /></div></div></div></>;
}