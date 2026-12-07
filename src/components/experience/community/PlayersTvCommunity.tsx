import { FanEventContent } from "@/components/circleEvents/FanEventContent";
import { readPendingRsvp } from "@/lib/circleEvents/pendingRsvp";
import { ArrowLeft } from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  BarChart3,
  Flame,
  ImageIcon,
  Navigation,
  ShoppingBag,
  CalendarDays,
  ChevronRight,
  Crown,
  Globe2,
  Layers,
  Minus,
  Plus,
  Pause,
  MapPin,
  MessageCircle,
  Play,
  Radio,
  RefreshCw,
  Sparkles,
  Star,
  Users,
  X,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEditable } from "../EditableContent";
import { usePreviewStatic } from "../previewMode";
import type { ExperiencePageKeyName } from "@/lib/experienceConfig";
import {
  COMMUNITY_EVENTS,
  COMMUNITY_GROUPS,
  COMMUNITY_MEDIA,
  COMMUNITY_STATS,
  DEMO_NOTICE,
  MAP_MODES,
  TRENDING_TOPICS,
  cityById,
  eventsForCity,
  formatCount,
  groupsForCity,
  trendingForCity,
  type CommunityTab,
  type ExploreLevel,
  type MapMode,
} from "@/lib/playersTvCommunity";
import { useCommunityPrefs } from "./communityPrefs";
import globePoster from "@/assets/community/globe_poster.webp.asset.json";
import type { EventPin, GlobeControls, PinPosition } from "./CommunityGlobe";
import { PublishedCircleEvents } from "./PublishedCircleEvents";
import { ALL_GROUPS, AthleteProfile, CircleScreen, EventDetails, EventsScreen, GroupDetails, GroupsScreen, RsvpButton, SectionHead } from "./CommunityScreens";
import { athleteById } from "@/lib/playersTvLeagues";
import type { HubCtx } from "./CommunityScreens";

/** three.js is browser-only, and the fan app is server-rendered: load the globe after hydration. */
const loadGlobe = () => import("./CommunityGlobe");
const CommunityGlobe = lazy(loadGlobe);
let globeWarm = false;
/** Fetch the globe code and draw its planet during idle time, before the fan opens the tab. */
export function preloadCommunityGlobe() {
  if (globeWarm || typeof window === "undefined") return;
  globeWarm = true;
  const poster = new Image();
  poster.src = globePoster.url;
  const run = () => { loadGlobe().then(m => m.earthCanvas()).catch(() => { globeWarm = false; }); };
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
  if (w.requestIdleCallback) w.requestIdleCallback(run, { timeout: 2000 });
  else window.setTimeout(run, 600);
}

const TABS: { id: CommunityTab; label: string; Icon: typeof Users }[] = [
  { id: "community", label: "Community", Icon: Users },
  { id: "events", label: "Events", Icon: CalendarDays },
  { id: "circle", label: "Circle", Icon: Crown },
  { id: "groups", label: "Groups", Icon: Layers },
];

const STAT_ICONS = { users: Users, broadcast: Radio, globe: Globe2, bolt: Zap };
const MODE_ICONS: Record<string, typeof Users> = { heatmap: BarChart3, events: MapPin, athletes: Navigation };
/** The city the glass card rides on before a fan picks one. */
const FEATURED_CITY_ID = "waco";
const REGION_CODES: Record<string, string> = { Texas: "TX", California: "CA", "New York": "NY", Georgia: "GA", Illinois: "IL", Florida: "FL", Ontario: "ON" };
const regionCode = (region: string) => REGION_CODES[region] ?? region;
function shortDate(iso: string) {
  const d = new Date(`${iso}T12:00:00`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

const TAB_HEADS: Record<CommunityTab, { title: string; sub: string; key: string; img: string }> = {
  community: { key: "playerstv.community.head", title: "Community", sub: "The global home for athletes, creators, and fans.", img: COMMUNITY_MEDIA.arena },
  events: { key: "playerstv.community.events", title: "Events", sub: "Discover athlete events, pop-ups, and exclusive experiences.", img: COMMUNITY_MEDIA.kyrieTour },
  circle: { key: "playerstv.community.circle", title: "Players Circle", sub: "An exclusive experience for our closest fans.", img: COMMUNITY_MEDIA.dameRed },
  groups: { key: "playerstv.community.groups", title: "Groups", sub: "Connect with fans who share your passions.", img: COMMUNITY_MEDIA.fans },
};

function HubHeader({ tab }: { tab: CommunityTab }) {
  const e = useEditable();
  const h = TAB_HEADS[tab];
  const imgKey = tab === "community" ? `${h.key}.image` : `${h.key}.head`;
  return (
    <header className="ptv-hub-head">
      <img src={e.img(imgKey, h.img)} alt="" />
      <div>
        <h1>{e.t(`${h.key}.title`, h.title)}</h1>
        <p>{e.long(`${h.key}.sub`, h.sub)}</p>
      </div>
    </header>
  );
}

/**
 * Instant poster: a still of the real globe in its opening pose. It shows the moment
 * the tab opens (and in editor thumbnails), then cross-fades into the live 3D globe.
 */
function StaticGlobe() {
  return (
    <div className="ptv-globe-static" aria-hidden="true">
      <img src={globePoster.url} alt="" decoding="async" fetchPriority="high" />
    </div>
  );
}

function SubTabs({ tab, setTab }: { tab: CommunityTab; setTab: (t: CommunityTab) => void }) {
  const e = useEditable();
  return (
    <div className="ptv-subtabs" role="tablist" aria-label="Community sections">
      {TABS.map(({ id, label }) => (
        <Button
          variant="ghost"
          role="tab"
          key={id}
          aria-selected={tab === id}
          className={tab === id ? "active" : ""}
          onClick={() => setTab(id)}
          {...e.tag(`playerstv.community.tab.${id}`)}
        >
          {tab === id && <motion.span layoutId="ptv-subtab-glow" className="ptv-subtab-glow" transition={{ type: "spring", stiffness: 420, damping: 34, mass: 0.7 }} />}
          <span>{e.t(`playerstv.community.tab.${id}.label`, label)}</span>
        </Button>
      ))}
    </div>
  );
}

function CommunityScreen({
  ctx,
  mode,
  setMode,
  selectedCityId,
  onSelectCity,
  level,
  setLevel,
  resetSignal,
  onReset,
  activeEventId,
  setActiveEventId,
  sponsored,
}: {
  activeEventId: string | null;
  setActiveEventId: (id: string | null) => void;
  ctx: HubCtx;
  mode: MapMode;
  setMode: (m: MapMode) => void;
  selectedCityId: string | null;
  onSelectCity: (id: string) => void;
  level: ExploreLevel;
  setLevel: (l: ExploreLevel) => void;
  resetSignal: number;
  onReset: () => void;
  sponsored: ReactNode;
}) {
  const e = useEditable();
  const staticPreview = usePreviewStatic();
  const reduced = useReducedMotion();
  const [rotationOverride, setRotationOverride] = useState<boolean | null>(null);
  const rotating = rotationOverride ?? !reduced;
  const [mounted, setMounted] = useState(false);
  const [globeReady, setGlobeReady] = useState(false);
  const [globeLost, setGlobeLost] = useState(false);
  const [pin, setPin] = useState<PinPosition | null>(null);
  const [eventPins, setEventPins] = useState<EventPin[]>([]);
  const [cityPins, setCityPins] = useState<EventPin[]>([]);
  const [following, setFollowing] = useState<Set<string>>(() => new Set());
  const controls = useRef<GlobeControls | null>(null);
  const toggleFollow = (id: string) => setFollowing(prev => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const activeEvent = activeEventId ? COMMUNITY_EVENTS.find(ev => ev.id === activeEventId) ?? null : null;
  const zoomedIn = level !== "global";
  // Labels only for the markers closest to the camera, so zooming in reveals names without clutter.
  const labelled = useMemo(() => {
    if (!zoomedIn && mode !== "events") return new Set<string>();
    const max = level === "venue" ? 8 : level === "city" ? 6 : 4;
    return new Set([...eventPins].sort((a, b) => b.front - a.front).slice(0, max).map(p => p.id));
  }, [eventPins, zoomedIn, mode, level]);
  const openPin = (id: string) => {
    const ev = COMMUNITY_EVENTS.find(x => x.id === id);
    if (!ev) return;
    setActiveEventId(id);
  };
  const openCity = (id: string) => {
    setActiveEventId(null);
    onSelectCity(id);
  };
  const city = cityById(selectedCityId);
  const area = city ?? cityById(FEATURED_CITY_ID);
  const mapEvents = city ? eventsForCity(city.id) : COMMUNITY_EVENTS;
  const nearbyAppearances = area ? eventsForCity(area.id) : [];
  const chooseMode = (next: MapMode) => {
    setActiveEventId(null);
    setMode(next);
    if (next === "athletes" && !city) onSelectCity(FEATURED_CITY_ID);
  };
  const lastLevel = useRef<ExploreLevel>("global");

  useEffect(() => { setMounted(true); }, []);

  const handleLevel = useMemo(() => (next: string) => {
    const value = next as ExploreLevel;
    if (value === lastLevel.current) return;
    lastLevel.current = value;
    setLevel(value);
  }, []);

  const pinCity = city ?? cityById(FEATURED_CITY_ID);
  const statAt = (id: string, pos: number) => {
    const st = COMMUNITY_STATS.find(x => x.id === id);
    if (!st) return null;
    const Icon = STAT_ICONS[st.icon as keyof typeof STAT_ICONS] ?? Sparkles;
    const p = `playerstv.community.stat.${st.id}`;
    return (
      <motion.div
        key={st.id}
        className={`ptv-stat pos${pos}`}
        initial={staticPreview || reduced ? false : { opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1 + 0.08 * pos, duration: 0.45 }}
        {...e.tag(p)}
      >
        <Icon size={20} strokeWidth={1.9} />
        <strong>{e.t(`${p}.value`, st.value)}</strong>
        <small>{e.t(`${p}.label`, st.label)}</small>
      </motion.div>
    );
  };

  return (
    <div className="ptv-screen">
      <div className="ptv-globe-stage">
        <div className="ptv-globe-platform" aria-hidden="true"><i /><i /><i /></div>
        <div className={globeReady ? "ptv-globe-holder ready" : "ptv-globe-holder"}>
          <StaticGlobe />
          {!staticPreview && mounted && !globeLost && (
            <Suspense fallback={null}>
              <CommunityGlobe
                onReady={() => setGlobeReady(true)}
                onLost={() => { setGlobeLost(true); setGlobeReady(false); }}
                mode={mode}
                selectedCityId={selectedCityId}
                onSelectCity={openCity}
                reducedMotion={!rotating}
                resetSignal={resetSignal}
                onLevel={handleLevel}
                onPin={setPin}
                onEventPins={setEventPins}
                onCityPins={setCityPins}
                controlsRef={controls}
                pinCityId={FEATURED_CITY_ID}
                focusEventId={activeEventId}
              />
            </Suspense>
          )}
          {pinCity && pin && !activeEvent && (
            <Button
              variant="ghost"
              type="button"
              className={pin.visible ? "ptv-globe-pin" : "ptv-globe-pin off"}
              style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
              onClick={() => openCity(pinCity.id)}
              aria-label={`Explore ${pinCity.name}`}
            >
              <MapPin size={18} className="ptv-globe-pin-ic" fill="currentColor" />
              <div>
                <strong>{pinCity.name}, {regionCode(pinCity.region)}</strong>
                <small>{pinCity.eventsThisWeek} events this week · {pinCity.liveNow} live now</small>
              </div>
              <ChevronRight size={16} />
            </Button>
          )}
          {!staticPreview && mounted && (
            <div className="ptv-evpins">
              {!activeEvent && cityPins.filter(p => p.id !== pinCity?.id && (p.x > 25 || p.y > 30)).sort((a, b) => b.front - a.front).filter((p, i, all) => all.slice(0, i).every(other => Math.hypot(p.x - other.x, p.y - other.y) > 19)).slice(0, 3).map(p => {
                const c = cityById(p.id);
                return c ? (
                  <Button variant="ghost" key={`city-${c.id}`} className="ptv-evpin labelled" style={{ left: `${p.x}%`, top: `${p.y}%` }} onClick={() => openCity(c.id)} aria-label={`Explore ${c.name}`}>
                    <i /><span>{c.name}<small>{c.eventsThisWeek} events</small></span>
                  </Button>
                ) : null;
              })}
              {mode !== "athletes" && eventPins.map(p => {
                const ev = COMMUNITY_EVENTS.find(x => x.id === p.id);
                if (!ev) return null;
                // With an event open, only its own label shows, so nothing crowds the beacon.
                const show = activeEventId ? activeEventId === p.id : labelled.has(p.id);
                return (
                  <button
                    type="button"
                    key={p.id}
                    className={`ptv-evpin${show ? " labelled" : ""}${activeEventId === p.id ? " active" : ""}${ev.circleOnly ? " circle" : ""}`}
                    style={{ left: `${p.x}%`, top: `${p.y}%`, opacity: Math.min(1, p.front * 2.2) }}
                    onClick={() => openPin(p.id)}
                    aria-label={`${ev.title}, ${shortDate(ev.date)}`}
                  >
                    <i />
                    {show && <span>{ev.title}<small>{shortDate(ev.date)}</small></span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>
        {!staticPreview && mounted && (
          <div className="ptv-globe-zoom">
            <Button variant="ghost" aria-label={rotating ? "Pause globe rotation" : "Start globe rotation"} aria-pressed={rotating} title={rotating ? "Pause globe rotation" : "Start globe rotation"} onClick={() => setRotationOverride(!rotating)}>{rotating ? <Pause size={15} /> : <Play size={15} />}</Button>
            <Button variant="ghost" aria-label="Zoom in" onClick={() => controls.current?.zoomBy(1.35)}><Plus size={15} /></Button>
            <Button variant="ghost" aria-label="Zoom out" onClick={() => controls.current?.zoomBy(1 / 1.35)}><Minus size={15} /></Button>
          </div>
        )}
        <span className="ptv-globe-hint">{activeEvent ? `Located · ${activeEvent.venue}` : zoomedIn ? `${eventPins.length} events in view · tap a pin` : "Pinch or scroll to zoom · tap a red pin"}</span>
        {!activeEvent && <>{statAt("live", 2)}{statAt("events", 3)}</>}
        {(city || level !== "global") && (
          <Button variant="ghost" className="ptv-globe-reset" onClick={() => { setActiveEventId(null); onReset(); }} aria-label="Reset the globe view">
            <RefreshCw size={13} />
          </Button>
        )}
      </div>

      {city && !activeEvent && (
        <section className="ptv-city-head" aria-label={`${city.name} city information`}>
          <div>
            <span className="ptv-eyebrow">{city.country}</span>
            <h2>{city.name}, {city.region}</h2>
            <p>{city.liveNow} live now · {city.eventsThisWeek} events this week</p>
          </div>
          <Button variant="ghost" className="ptv-city-close" onClick={() => onSelectCity("")} aria-label="Close city information"><X size={15} /></Button>
        </section>
      )}

        <AnimatePresence>
          {activeEvent && (
            <motion.div
              key={activeEvent.id}
              className="ptv-evcard"
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.97 }}
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
            >
              <div className="ptv-evcard-media">
                <img src={activeEvent.image} alt="" />
                <span className="ptv-evcard-live"><i />{shortDate(activeEvent.date)}</span>
              </div>
              <div className="ptv-evcard-copy">
                <span className="ptv-eyebrow">{activeEvent.circleOnly ? "Players Circle · " : ""}{activeEvent.kind}</span>
                <h3>{activeEvent.title}</h3>
                <p><MapPin size={11} />{activeEvent.venue}</p>
                <p className="dim">{(() => { const c = cityById(activeEvent.cityId); return c ? `${c.name}, ${c.countryCode === "US" ? regionCode(c.region) : c.country}` : ""; })()}</p>
                <div className="ptv-evcard-facts">
                  <span><CalendarDays size={11} />{activeEvent.time}</span>
                  <span><Users size={11} />{activeEvent.guest}</span>
                </div>
                <div className="ptv-evcard-actions">
                  <RsvpButton going={ctx.prefs.isRsvped(activeEvent.id)} onToggle={() => ctx.prefs.toggleRsvp(activeEvent.id)} />
                  <Button variant="ghost" className="ptv-evcard-view" asChild>
                    <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${activeEvent.venue} ${cityById(activeEvent.cityId)?.name ?? ""}`)}`} target="_blank" rel="noreferrer"><Navigation size={11} />Directions</a>
                  </Button>
                  <Button variant="ghost" className="ptv-evcard-view" onClick={() => ctx.onOpenEvent(activeEvent.id)}>Details<ChevronRight size={12} /></Button>
                </div>
              </div>
              <Button variant="ghost" className="ptv-evcard-x" aria-label="Close event" onClick={() => setActiveEventId(null)}><X size={13} /></Button>
            </motion.div>
          )}
        </AnimatePresence>
      <div className="ptv-globe-modes" role="tablist" aria-label="Globe views">
        {MAP_MODES.map(m => {
          const Icon = MODE_ICONS[m.id] ?? Sparkles;
          return (
            <Button
              variant="ghost"
              role="tab"
              key={m.id}
              aria-selected={mode === m.id}
              className={mode === m.id ? "active" : ""}
              onClick={() => chooseMode(m.id)}
              {...e.tag(`playerstv.community.mode.${m.id}`)}
            >
              <Icon size={15} />{e.t(`playerstv.community.mode.${m.id}.label`, m.label)}
            </Button>
          );
        })}
      </div>
      <p className="ptv-demo-chip" {...e.tag("playerstv.community.globe.demo")}>{e.t("playerstv.community.globe.demo", DEMO_NOTICE)}</p>

      {mode === "events" && (
        <section aria-label="Event map results">
          <SectionHead id="mapResults" title={city ? `Events in ${city.name}` : "Events Around the World"} Icon={MapPin} />
          <div className="ptv-rail">
            {mapEvents.map(ev => (
              <Button variant="ghost" className="ptv-city-event" key={ev.id} aria-label={`Locate ${ev.title}`} onClick={() => { onSelectCity(ev.cityId); openPin(ev.id); }}>
                <img src={e.img(`playerstv.community.event.${ev.id}.image`, ev.image)} alt="" loading="lazy" />
                <div><h3>{e.t(`playerstv.community.event.${ev.id}.title`, ev.title)}</h3><p><MapPin size={10} />{cityById(ev.cityId)?.name}</p><small>{shortDate(ev.date)} · {ev.time}</small></div>
                <ChevronRight size={14} />
              </Button>
            ))}
          </div>
        </section>
      )}
      {mode === "athletes" && area && (
        <section aria-label="Nearby athlete appearances">
          <SectionHead id="nearbyAppearances" title={`Athlete Appearances · ${area.name}`} Icon={Star} />
          <div className="ptv-rail">
            {nearbyAppearances.map(ev => (
              <Button variant="ghost" className="ptv-city-event" key={ev.id} aria-label={`View appearance at ${ev.title}`} onClick={() => ctx.onOpenEvent(ev.id)}>
                <img src={e.img(`playerstv.community.event.${ev.id}.image`, ev.image)} alt="" loading="lazy" />
                <div><h3>{e.t(`playerstv.community.event.${ev.id}.guest`, ev.guest)}</h3><p>{e.t(`playerstv.community.event.${ev.id}.title`, ev.title)}</p><small>{shortDate(ev.date)} · {ev.venue}</small></div>
                <ChevronRight size={14} />
              </Button>
            ))}
          </div>
          <p className="ptv-demo-chip">{e.t("playerstv.community.nearby.notice", "Sample appearances in the selected city — athlete locations and attendance are not confirmed.")}</p>
        </section>
      )}

      {/* City discovery: what the globe reveals as the fan flies in. */}
      <AnimatePresence initial={false}>
        {city && (
          <motion.section
            key={city.id}
            className="ptv-city-sheet"
            initial={staticPreview || reduced ? { opacity: 0 } : { opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 18 }}
            transition={{ duration: 0.34, ease: [0.22, 0.8, 0.25, 1] }}
          >
            <header className="ptv-city-head">
              <div>
                <span className="ptv-eyebrow">{level === "venue" ? "Venue & gatherings" : level === "city" ? "City view" : level === "country" ? "Country view" : "Global view"}</span>
                <h2>{city.name}{city.region ? `, ${city.region}` : ""}</h2>
                <p>{e.t("playerstv.community.city.sub", "Discover what's happening around you.")}</p>
              </div>
              <Button variant="ghost" className="ptv-city-close" onClick={() => { setActiveEventId(null); onSelectCity(""); }} aria-label="Close city panel"><X size={15} /></Button>
            </header>

            <div className="ptv-city-stats">
              <span><Users size={12} />{formatCount(city.members)} members</span>
              <span><Radio size={12} />{city.liveNow} live now</span>
              <span><CalendarDays size={12} />{city.eventsThisWeek} events this week</span>
            </div>

            <SectionHead id={`city${city.id}Events`} title="Athlete Events Near You" Icon={CalendarDays} />
            <div className="ptv-rail">
              {eventsForCity(city.id).length ? eventsForCity(city.id).map(ev => (
                <Button variant="ghost" className="ptv-city-event" key={ev.id} onClick={() => ctx.onOpenEvent(ev.id)}>
                  <img src={ev.image} alt="" loading="lazy" />
                  <div><h3>{ev.title}</h3><p><MapPin size={10} />{ev.venue}</p><small>{ev.date} · {ev.time}</small></div>
                  <ChevronRight size={14} />
                </Button>
              )) : <p className="ptv-empty">No sample events listed here yet.</p>}
            </div>

            <SectionHead id={`city${city.id}Athletes`} title="Athletes Connected to This Area" Icon={Star} />
            <div className="ptv-athletes">
              {[`${city.topSport} athlete guest — TBA`, "PlayersTV creator", "Community host"].map((name, i) => (
                <div className="ptv-athlete" key={name}>
                  <span>{i + 1}</span>
                  <div><strong>{name}</strong><small>Verified public appearance listing pending</small></div>
                  <Button variant="ghost" className={following.has(name) ? "ptv-save on" : "ptv-save"} aria-pressed={following.has(name)} onClick={() => toggleFollow(name)}>{following.has(name) ? "Following" : "Follow"}</Button>
                </div>
              ))}
            </div>

            <SectionHead id={`city${city.id}Groups`} title="Local Fan Communities" Icon={Users} />
            <div className="ptv-group-list">
              {groupsForCity(city.id).map(g => (
                <Button variant="ghost" className="ptv-group-row" key={g.id} onClick={() => ctx.onOpenGroup(g.id)}>
                  <span className="ptv-group-ic"><Users size={15} /></span>
                  <div><h3>{g.name} — {city.name}</h3><p>{formatCount(g.members)} members</p></div>
                  <ChevronRight size={15} />
                </Button>
              ))}
            </div>

            <SectionHead id={`city${city.id}Trending`} title="Trending in This City" Icon={MessageCircle} />
            <div className="ptv-trending-tags">
              {trendingForCity(city.id).map(t => <span key={t}>{t}</span>)}
            </div>

            <SectionHead id={`city${city.id}Exclusive`} title="Exclusive Experiences" Icon={Crown} />
            <div className="ptv-rail">
              {COMMUNITY_EVENTS.filter(ev => ev.circleOnly).slice(0, 2).map(ev => (
                <Button variant="ghost" className="ptv-city-event" key={ev.id} onClick={() => ctx.onOpenEvent(ev.id)}>
                  <img src={ev.image} alt="" loading="lazy" />
                  <div><h3>{ev.title}</h3><p><MapPin size={10} />{ev.venue}</p><small>Members only</small></div>
                  <ChevronRight size={14} />
                </Button>
              ))}
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <div className="ptv-pad">
        <motion.div className="ptv-live-card" whileHover={{ y: -3 }} {...e.tag("playerstv.community.live")}>
          <div className="ptv-live-thumb">
            <img src={e.img("playerstv.community.live.image", COMMUNITY_MEDIA.kyrieTour)} alt="" loading="lazy" />
            <span className="ptv-live-pill"><i />{e.t("playerstv.community.live.pill", "LIVE")}</span>
          </div>
          <div className="ptv-live-copy">
            <h3>{e.t("playerstv.community.live.title", "PlayersTV Global Community")}</h3>
            <p>{e.t("playerstv.community.live.sub", "Join the conversation · 4.2K online")}</p>
          </div>
          <Button variant="ghost" className="ptv-live-go" onClick={() => ctx.onNavigate("social")} aria-label="Join the conversation"><Play size={14} fill="currentColor" /></Button>
        </motion.div>
      </div>

      {sponsored}

      <SectionHead id="trending" title="Trending in the Community" action="View all" Icon={BarChart3} onAction={() => ctx.onNavigate("social")} />
      <div className="ptv-nfx-row" role="list">
        {TRENDING_TOPICS.map((t, i) => {
          const p = `playerstv.community.trending.${t.id}`;
          return (
            <motion.button
              type="button"
              role="listitem"
              key={t.id}
              className="ptv-nfx-card"
              initial={staticPreview || reduced ? false : { opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.05 * i, duration: 0.45, ease: [0.22, 0.8, 0.25, 1] }}
              whileTap={{ scale: 0.97 }}
              onClick={() => ctx.onNavigate("social")}
              {...e.tag(p)}
            >
              <span className="ptv-nfx-media">
                <img src={e.img(`${p}.image`, t.image)} alt="" loading="lazy" />
              </span>
              <h3>{e.t(`${p}.title`, t.title)}</h3>
              <p>{formatCount(t.posts)} posts</p>
            </motion.button>
          );
        })}
      </div>

      <SectionHead id="upcoming" title="Upcoming Community Events" action="View all" Icon={CalendarDays} onAction={ctx.onViewAllEvents} />
      <div className="ptv-nfx-row" role="list">
        {COMMUNITY_EVENTS.slice(0, 8).map(ev => {
          const c = cityById(ev.cityId);
          return (
            <div className="ptv-nfx-card event" role="listitem" key={ev.id}>
              <button type="button" className="ptv-nfx-media" onClick={() => ctx.onOpenEvent(ev.id)} aria-label={`Open ${ev.title}`}>
                <img src={ev.image} alt="" loading="lazy" />
                <span className="ptv-nfx-date"><b>{shortDate(ev.date).split(" ")[0]}</b>{shortDate(ev.date).split(" ")[1]}</span>
                {ev.circleOnly && <span className="ptv-nfx-chip gold"><Crown size={11} />Circle</span>}
              </button>
              <h3>{ev.title}</h3>
              <p><MapPin size={11} />{c ? `${c.name}${c.countryCode === "US" ? `, ${regionCode(c.region)}` : ""}` : ev.venue} · {ev.time}</p>
              <div className="ptv-nfx-actions">
                <RsvpButton going={ctx.prefs.isRsvped(ev.id)} onToggle={() => ctx.prefs.toggleRsvp(ev.id)} />
                <Button variant="ghost" className="ptv-pill-btn" onClick={() => ctx.onOpenEvent(ev.id)}>Details</Button>
              </div>
            </div>
          );
        })}
      </div>

      <SectionHead id="conversation" title="Join the Conversation" Icon={MessageCircle} />
      <form className="ptv-convo" onSubmit={(event) => { event.preventDefault(); ctx.onNavigate("social"); }}>
        <span className="ptv-convo-av"><img src={COMMUNITY_MEDIA.fans} alt="" /><i /></span>
        <label>
          <span className="sr-only">Share something with the community</span>
          <input placeholder={e.t("playerstv.community.convo.placeholder", "What's happening in the PlayersTV community?")} />
          <ImageIcon size={16} />
        </label>
      </form>
    </div>
  );
}

export function CommunityHub({ onNavigate, initialTab = "community" }: { onNavigate: (key: ExperiencePageKeyName) => void; initialTab?: CommunityTab }) {
  const [tab, setTab] = useState<CommunityTab>(initialTab);
  const [mode, setMode] = useState<MapMode>("heatmap");
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null);
  const [level, setLevel] = useState<ExploreLevel>("global");
  const [resetSignal, setResetSignal] = useState(0);
  const [eventOpen, setEventOpen] = useState<string | null>(null);
  const [groupOpen, setGroupOpen] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>("All");
  const [activeEventId, setActiveEventId] = useState<string | null>(null);
  const [dir, setDir] = useState(1);
  // Returning from Google sign-in mid-RSVP: reopen that event on the Events tab.
  useEffect(() => { const p = readPendingRsvp(); if (p) { setTab("events"); setEventOpen(p.eventId); } }, []);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const goTab = (next: CommunityTab) => {
    const a = TABS.findIndex(t => t.id === tab), b = TABS.findIndex(t => t.id === next);
    setDir(b >= a ? 1 : -1);
    setEventOpen(null); setGroupOpen(null); setAthleteOpen(null);
    setTab(next);
  };
  // Swipe left/right anywhere outside the globe and sideways rails to move between sections.
  const onSwipeStart = (ev: React.PointerEvent) => {
    const t = ev.target as HTMLElement;
    swipe.current = t.closest(".ptv-globe-stage,.ptv-rail,.ptv-nfx-row,.ptv-globe-modes,.ptv-filters,input,textarea") ? null : { x: ev.clientX, y: ev.clientY };
  };
  const onSwipeEnd = (ev: React.PointerEvent) => {
    const s0 = swipe.current; swipe.current = null;
    if (!s0 || eventOpen || groupOpen || athleteOpen) return;
    const dx = ev.clientX - s0.x, dy = ev.clientY - s0.y;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
    const i = TABS.findIndex(t => t.id === tab) + (dx < 0 ? 1 : -1);
    if (i >= 0 && i < TABS.length) goTab(TABS[i].id);
  };
  const prefs = useCommunityPrefs();
  const [athleteOpen, setAthleteOpen] = useState<string | null>(null);

  const ctx: HubCtx = {
    prefs,
    onOpenEvent: (id) => { setAthleteOpen(null); setEventOpen(id); },
    onOpenGroup: (id) => { setAthleteOpen(null); setGroupOpen(id); },
    onOpenAthlete: (id) => { setEventOpen(null); setGroupOpen(null); setAthleteOpen(id); },
    onViewOnGlobe: (cityId, eventId) => { goTab("community"); setMode("events"); setSelectedCityId(cityId); setActiveEventId(eventId ?? null); },
    onNavigate,
    onViewAllEvents: () => goTab("events"),
  };

  const openEvent = eventOpen ? COMMUNITY_EVENTS.find(ev => ev.id === eventOpen) ?? null : null;
  const publishedEventOpen = eventOpen && !openEvent ? eventOpen : null;
  const openGroup = groupOpen ? ALL_GROUPS.find(g => g.id === groupOpen) ?? null : null;
  const openAthlete = athleteById(athleteOpen) ?? null;

  const selectCity = (id: string) => setSelectedCityId(id || null);
  const resetGlobe = () => { setActiveEventId(null); setSelectedCityId(null); setResetSignal(v => v + 1); setLevel("global"); setMode("heatmap"); };

  return (
    <div className="ptv-community-hub" onPointerDown={onSwipeStart} onPointerUp={onSwipeEnd} onPointerCancel={() => { swipe.current = null; }}>
      {!eventOpen && !openGroup && !openAthlete && <HubHeader tab={tab} />}
      <SubTabs tab={tab} setTab={goTab} />
      <AnimatePresence mode="wait" initial={false}>
        {publishedEventOpen ? (
          <motion.div key={`published-${publishedEventOpen}`} className="ce-in-app-event" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}><Button variant="ghost" className="ce-event-back" onClick={() => setEventOpen(null)}><ArrowLeft size={16} />Back to events</Button><FanEventContent id={publishedEventOpen} /></motion.div>
        ) : openEvent ? (
          <EventDetails key={`ev-${openEvent.id}`} event={openEvent} ctx={ctx} onClose={() => setEventOpen(null)} />
        ) : openAthlete ? (
          <AthleteProfile key={`ath-${openAthlete.id}`} athlete={openAthlete} ctx={ctx} onClose={() => setAthleteOpen(null)} />
        ) : openGroup ? (
          <GroupDetails key={`gr-${openGroup.id}`} group={openGroup} ctx={ctx} onClose={() => setGroupOpen(null)} />
        ) : (
          <motion.div
            key={tab}
            className="ptv-tab-body"
            initial={{ opacity: 0, x: 28 * dir, filter: "blur(6px)" }}
            animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, x: -28 * dir, filter: "blur(6px)" }}
            transition={{ duration: 0.34, ease: [0.22, 0.8, 0.25, 1] }}
          >
            {tab === "community" && (
              <CommunityScreen
                ctx={ctx}
                mode={mode}
                setMode={setMode}
                selectedCityId={selectedCityId}
                onSelectCity={selectCity}
                level={level}
                setLevel={setLevel}
                resetSignal={resetSignal}
                onReset={resetGlobe}
                activeEventId={activeEventId}
                setActiveEventId={setActiveEventId}
                sponsored={<PublishedCircleEvents sponsoredOnly onOpenEvent={ctx.onOpenEvent} />}
              />
            )}
            {tab === "events" && <EventsScreen ctx={ctx} filter={filter} setFilter={setFilter} />}
            {tab === "circle" && <CircleScreen ctx={ctx} />}
            {tab === "groups" && <GroupsScreen ctx={ctx} />}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
