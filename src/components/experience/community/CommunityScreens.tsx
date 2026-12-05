import { PublishedCircleEvents } from "./PublishedCircleEvents";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  BarChart3,
  Bell,
  Bookmark,
  CalendarDays,
  CalendarPlus,
  Camera,
  Check,
  ChevronRight,
  Crown,
  Flame,
  Gift,
  Globe2,
  Lock,
  MapPin,
  MessageCircle,
  Play,
  Radio,
  Send,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Users,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEditable } from "../EditableContent";
import type { ExperiencePageKeyName } from "@/lib/experienceConfig";
import { PLAYERSTV_MEDIA } from "@/lib/playersTvContent";
import {
  CIRCLE_BENEFITS,
  CIRCLE_EXPERIENCES,
  CIRCLE_GIVEAWAYS,
  COMMUNITY_CITIES,
  COMMUNITY_EVENTS,
  COMMUNITY_GROUPS,
  DEMO_NOTICE,
  EVENT_FILTERS,
  cityById,
  distanceKm,
  formatCount,
  type CommunityEvent,
  type CommunityGroup,
} from "@/lib/playersTvCommunity";
import { COMMUNITY_ATHLETES, GROUP_LEAGUES, TEAM_GROUPS, athletesNear, initials, popularNear, searchGroups, type CommunityAthlete, type GroupLeague, type TeamGroup } from "@/lib/playersTvLeagues";
import { BadgeCheck, LocateFixed, Search, Video, X } from "lucide-react";
import type { useCommunityPrefs } from "./communityPrefs";

function FollowButton({ id }: { id: string }) {
  const [on, setOn] = useState(false);
  return <Button variant="ghost" className={on ? "ptv-save on" : "ptv-save"} aria-pressed={on} aria-label={`Follow ${id}`} onClick={() => setOn(v => !v)}>{on ? "Following" : "Follow"}</Button>;
}

export type HubCtx = {
  onViewAllEvents?: () => void;
  prefs: ReturnType<typeof useCommunityPrefs>;
  onOpenEvent: (id: string) => void;
  onOpenGroup: (id: string) => void;
  onOpenAthlete: (id: string) => void;
  onViewOnGlobe: (cityId: string, eventId?: string) => void;
  onNavigate: (key: ExperiencePageKeyName) => void;
};

const ICONS = {
  bolt: Zap, crown: Crown, gift: Gift, video: Play, chat: MessageCircle, bag: ShoppingBag,
  flame: Flame, star: Star, chart: BarChart3, pin: MapPin, send: Send, globe: Globe2, users: Users, broadcast: Radio,
};

/** Apple-style capsule: solid white to RSVP, red with a check once you're going. */
export function RsvpButton({ going, onToggle, full }: { going: boolean; onToggle: () => void; full?: boolean }) {
  return (
    <Button
      variant="ghost"
      aria-pressed={going}
      className={`ptv-rsvp-btn${going ? " on" : ""}${full ? " full" : ""}`}
      onClick={(event) => { event.stopPropagation(); onToggle(); }}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={going ? "going" : "rsvp"}
          initial={{ opacity: 0, y: 6, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.9 }}
          transition={{ duration: 0.18 }}
        >
          {going ? <><Check size={13} strokeWidth={3} />Going</> : <><CalendarPlus size={13} strokeWidth={2.4} />RSVP</>}
        </motion.span>
      </AnimatePresence>
    </Button>
  );
}

export function SectionHead({ id, title, action, onAction, Icon }: { id: string; title: string; action?: string; onAction?: () => void; Icon?: typeof Users }) {
  const e = useEditable();
  return (
    <div className="ptv-section-head">
      <h2>{Icon && <Icon size={15} />}{e.t(`playerstv.community.${id}.title`, title)}</h2>
      {action && <Button variant="ghost" className="ptv-link-btn" onClick={onAction}>{action}<ChevronRight size={13} /></Button>}
    </div>
  );
}

function DemoChip({ id = "notice" }: { id?: string }) {
  const e = useEditable();
  return <p className="ptv-demo-chip" {...e.tag(`playerstv.community.${id}.demo`)}>{e.t(`playerstv.community.${id}.demo`, DEMO_NOTICE)}</p>;
}

/** "7:00 PM" + "2026-11-20" -> "20261120T190000" for calendar files. */
function icsStamp(date: string, time: string) {
  const [hm, suffix] = time.trim().split(" ");
  const [h, m] = hm.split(":").map(Number);
  let hour = h ?? 0;
  if (suffix?.toUpperCase() === "PM" && hour !== 12) hour += 12;
  if (suffix?.toUpperCase() === "AM" && hour === 12) hour = 0;
  return `${date.replace(/-/g, "")}T${String(hour).padStart(2, "0")}${String(m ?? 0).padStart(2, "0")}00`;
}

function calendarFile(event: CommunityEvent) {
  const body = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//PlayersTV//Community//EN", "BEGIN:VEVENT",
    `UID:${event.id}@playerstv`, `DTSTAMP:${icsStamp(event.date, event.time)}`,
    `DTSTART:${icsStamp(event.date, event.time)}`, `SUMMARY:${event.title}`,
    `LOCATION:${event.venue}`, `DESCRIPTION:${event.description}`, "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(body)}`;
}

function EventCard({ event, ctx, wide = false }: { event: CommunityEvent; ctx: HubCtx; wide?: boolean }) {
  const e = useEditable();
  const p = `playerstv.community.event.${event.id}`;
  const city = cityById(event.cityId);
  const rsvped = ctx.prefs.isRsvped(event.id);
  const saved = ctx.prefs.isSaved(event.id);
  return (
    <motion.article
      className={`ptv-event-card${wide ? " wide" : ""}`}
      whileTap={{ scale: 0.985 }}
      {...e.tag(p, "playerstv.community.events")}
    >
      <Button variant="ghost" type="button" className="ptv-event-press" onClick={() => ctx.onOpenEvent(event.id)} aria-label={`Open ${event.title}`}>
        <img src={e.img(`${p}.image`, event.image)} alt="" loading="lazy" />
        <span className={`ptv-event-kind${event.virtual ? " live" : ""}`}>{event.virtual ? <Video size={10} /> : null}{event.circleOnly ? <Lock size={10} /> : null}{e.t(`${p}.kind`, event.kind)}</span>
        <div className="ptv-event-body">
          <h3>{e.t(`${p}.title`, event.title)}</h3>
          <p><MapPin size={11} />{e.t(`${p}.venue`, `${event.venue} · ${city?.name ?? ""}`)}</p>
          <p><CalendarDays size={11} />{e.t(`${p}.when`, `${event.date} · ${event.time}`)}</p>
          <small>{e.t(`${p}.guest`, event.guest)}</small>
        </div>
      </Button>
      <div className="ptv-event-actions">
        <RsvpButton going={rsvped} onToggle={() => ctx.prefs.toggleRsvp(event.id)} />
        <Button variant="ghost" className={saved ? "ptv-save on" : "ptv-save"} aria-pressed={saved} onClick={() => ctx.prefs.toggleSaved(event.id)}>
          <Bookmark size={13} fill={saved ? "currentColor" : "none"} />
        </Button>
      </div>
    </motion.article>
  );
}

export function EventsScreen({ ctx, filter, setFilter }: { ctx: HubCtx; filter: string; setFilter: (v: string) => void }) {
  const e = useEditable();
  const near = useMemo(() => {
    const home = COMMUNITY_CITIES.find(c => c.id === "waco")!;
    return [...COMMUNITY_EVENTS].map(ev => ({ ev, km: distanceKm(home, cityById(ev.cityId) ?? home) })).sort((a, b) => a.km - b.km);
  }, []);

  const list = useMemo(() => {
    if (filter === "Near You") return near.map(n => n.ev);
    if (filter === "Athletes") return COMMUNITY_EVENTS.filter(ev => ev.kind === "Meet & Greet" || ev.kind === "Athlete Mixer");
    if (filter === "Pop-Ups") return COMMUNITY_EVENTS.filter(ev => ev.kind === "Pop-Up" || ev.kind === "Launch Event");
    if (filter === "Virtual") return COMMUNITY_EVENTS.filter(ev => ev.virtual);
    if (filter === "Players Circle") return COMMUNITY_EVENTS.filter(ev => ev.circleOnly);
    return COMMUNITY_EVENTS;
  }, [filter, near]);

  const featured = list[0] ?? COMMUNITY_EVENTS[0];
  const savedEvents = COMMUNITY_EVENTS.filter(ev => ctx.prefs.prefs.saved.includes(ev.id));

  return (
    <div className="ptv-screen">
      <PublishedCircleEvents onOpenEvent={ctx.onOpenEvent} />

      <div className="ptv-filters ptv-sub-filters" role="tablist">
        {EVENT_FILTERS.map(f => (
          <Button variant="ghost" role="tab" key={f} aria-selected={f === filter} className={f === filter ? "active" : ""} onClick={() => setFilter(f)}>{f}</Button>
        ))}
      </div>

      {featured && (
        <div className="ptv-pad">
          <motion.div className="ptv-feature" whileHover={{ y: -3 }} {...e.tag(`playerstv.community.event.${featured.id}.feature`)}>
            <img src={e.img(`playerstv.community.event.${featured.id}.image`, featured.image)} alt="" />
            <div>
              <span className="ptv-eyebrow">{e.t("playerstv.community.events.featured", "Featured experience")}</span>
              <h2>{e.t(`playerstv.community.event.${featured.id}.title`, featured.title)}</h2>
              <p>{e.long(`playerstv.community.event.${featured.id}.description`, featured.description)}</p>
              <div className="ptv-feature-meta">
                <span><MapPin size={11} />{featured.venue}</span>
                <span><CalendarDays size={11} />{featured.date} · {featured.time}</span>
              </div>
              <div className="ptv-event-actions">
                <RsvpButton going={ctx.prefs.isRsvped(featured.id)} onToggle={() => ctx.prefs.toggleRsvp(featured.id)} />
                <Button variant="ghost" className="ptv-ghost-btn" onClick={() => ctx.onOpenEvent(featured.id)}>Details<ChevronRight size={13} /></Button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      <SectionHead id="eventsUpcoming" title="Upcoming Events" Icon={CalendarDays} />
      <div className="ptv-rail">
        {list.map(ev => <EventCard key={ev.id} event={ev} ctx={ctx} />)}
        {!list.length && <p className="ptv-empty">No events match this filter yet.</p>}
      </div>

      <SectionHead id="eventsNear" title="Events Near You" Icon={MapPin} />
      <div className="ptv-rail">
        {near.slice(0, 5).map(({ ev, km }) => (
          <div className="ptv-rail-item" key={ev.id}>
            <EventCard event={ev} ctx={ctx} />
            <small className="ptv-distance">{km} km from Waco, TX</small>
          </div>
        ))}
      </div>

      <SectionHead id="eventsMeet" title="Athlete Meet & Greets" Icon={Users} />
      <div className="ptv-rail">
        {COMMUNITY_EVENTS.filter(ev => ev.kind === "Meet & Greet" || ev.kind === "Athlete Mixer").map(ev => <EventCard key={ev.id} event={ev} ctx={ctx} />)}
      </div>

      <SectionHead id="eventsLaunch" title="PlayersTV Launch Events" Icon={Radio} />
      <div className="ptv-rail">
        {COMMUNITY_EVENTS.filter(ev => ev.kind === "Launch Event").map(ev => <EventCard key={ev.id} event={ev} ctx={ctx} />)}
      </div>

      <SectionHead id="eventsExclusive" title="Exclusive Experiences" Icon={Crown} />
      <div className="ptv-rail">
        {COMMUNITY_EVENTS.filter(ev => ev.circleOnly).map(ev => <EventCard key={ev.id} event={ev} ctx={ctx} />)}
      </div>

      <SectionHead id="eventsSaved" title="Saved Events" Icon={Bookmark} />
      <div className="ptv-rail">
        {savedEvents.length ? savedEvents.map(ev => <EventCard key={ev.id} event={ev} ctx={ctx} />) : <p className="ptv-empty">Save an event to keep it here.</p>}
      </div>
      <DemoChip id="events" />
    </div>
  );
}

export function EventDetails({ event, ctx, onClose }: { event: CommunityEvent; ctx: HubCtx; onClose: () => void }) {
  const e = useEditable();
  const p = `playerstv.community.event.${event.id}`;
  const city = cityById(event.cityId);
  const [note, setNote] = useState("");
  const rsvped = ctx.prefs.isRsvped(event.id);
  const saved = ctx.prefs.isSaved(event.id);

  const share = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    const text = `${event.title} — ${event.venue}, ${event.date} at ${event.time}`;
    try {
      if (navigator.share) { await navigator.share({ title: event.title, text, url }); setNote("Shared"); return; }
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setNote("Link copied");
    } catch { setNote("Copy this page's link to share"); }
  };

  return (
    <motion.div className="ptv-sheet ptv-event-sheet" initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 26 }} transition={{ duration: 0.3, ease: [0.22, 0.8, 0.25, 1] }}>
      <div className="ptv-sheet-cover">
        <img src={e.img(`${p}.image`, event.image)} alt="" />
        <Button variant="ghost" className="ptv-sheet-close" onClick={onClose} aria-label="Close event"><ArrowLeft size={17} /></Button>
        <span className={`ptv-event-kind${event.virtual ? " live" : ""}`}>{event.virtual ? <Video size={10} /> : null}{event.circleOnly ? <Lock size={10} /> : null}{event.kind}</span>
      </div>
      <div className="ptv-sheet-body">
        <h1>{e.t(`${p}.title`, event.title)}</h1>
        <p className="ptv-sheet-desc">{e.long(`${p}.description`, event.description)}</p>
        <ul className="ptv-fact-list">
          <li><MapPin size={13} /><span><strong>{e.t(`${p}.venue`, event.venue)}</strong><small>{city ? `${city.name}, ${city.region}` : ""}</small></span></li>
          <li><CalendarDays size={13} /><span><strong>{e.t(`${p}.date`, event.date)}</strong><small>{e.t(`${p}.time`, event.time)}</small></span></li>
          <li><Users size={13} /><span><strong>{e.t(`${p}.guest`, event.guest)}</strong><small>Guest listing is a sample placeholder</small></span></li>
        </ul>
        <div className="ptv-sheet-actions">
          <RsvpButton full going={rsvped} onToggle={() => ctx.prefs.toggleRsvp(event.id)} />
          <div className="ptv-sheet-row">
            <Button variant="ghost" className={saved ? "ptv-save on" : "ptv-save"} aria-pressed={saved} onClick={() => ctx.prefs.toggleSaved(event.id)}>
              <Bookmark size={13} fill={saved ? "currentColor" : "none"} />{saved ? "Saved" : "Save"}
            </Button>
            <Button variant="ghost" className="ptv-ghost-btn" asChild>
              <a href={calendarFile(event)} download={`${event.id}.ics`}><CalendarPlus size={13} />Calendar</a>
            </Button>
            <Button variant="ghost" className="ptv-ghost-btn" onClick={share}><Share2 size={13} />Share</Button>
          </div>
          <Button variant="ghost" className="ptv-ghost-btn full" onClick={() => { ctx.onViewOnGlobe(event.cityId, event.id); onClose(); }}>
            <Globe2 size={14} />View on Globe
          </Button>
          {note && <p className="ptv-sheet-note">{note}</p>}
        </div>
        <DemoChip id="eventDetail" />
      </div>
    </motion.div>
  );
}

export function CircleScreen({ ctx }: { ctx: HubCtx }) {
  const e = useEditable();
  const member = ctx.prefs.prefs.circle;
  const saved = COMMUNITY_EVENTS.filter(ev => ctx.prefs.prefs.saved.includes(ev.id));

  return (
    <div className="ptv-screen">

      <div className="ptv-emblem-stage" {...e.tag("playerstv.community.circle.emblem")}>
        <motion.div
          className={member ? "ptv-emblem member" : "ptv-emblem"}
          whileTap={{ scale: 0.94 }}
          transition={{ type: "spring", stiffness: 320, damping: 18 }}
        >
          <span className="ptv-emblem-halo" aria-hidden="true" />
          <span className="ptv-emblem-ring" aria-hidden="true" />
          <Crown size={34} strokeWidth={1.6} />
          <strong>PLAYERS<br />CIRCLE</strong>
        </motion.div>
        <p className="ptv-emblem-note">{member ? e.t("playerstv.community.circle.memberNote", "You're a Circle member.") : e.t("playerstv.community.circle.guestNote", "Membership unlocks early access, member nights and giveaways.")}</p>
      </div>

      <div className="ptv-benefits">
        {CIRCLE_BENEFITS.map((b, i) => {
          const Icon = ICONS[b.icon as keyof typeof ICONS] ?? Sparkles;
          const p = `playerstv.community.circle.benefit.${b.id}`;
          return (
            <motion.div className="ptv-benefit" key={b.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i, duration: 0.35 }} {...e.tag(p)}>
              <Icon size={18} /><h3>{e.t(`${p}.title`, b.title)}</h3><p>{e.long(`${p}.body`, b.body)}</p>
            </motion.div>
          );
        })}
      </div>

      <div className="ptv-pad">
        <Button variant="ghost" className="ptv-circle-cta" onClick={() => (member ? ctx.prefs.leaveCircle() : ctx.prefs.joinCircle())}>
          {member ? <Check size={15} /> : <Crown size={15} />}{member ? e.t("playerstv.community.circle.leave", "Leave Players Circle") : e.t("playerstv.community.circle.join", "Join Players Circle")}
        </Button>
      </div>

      <SectionHead id="circleExp" title="Exclusive Athlete Experiences" Icon={Sparkles} />
      <div className="ptv-rail">
        {CIRCLE_EXPERIENCES.map(x => {
          const p = `playerstv.community.circle.exp.${x.id}`;
          return (
            <motion.div className="ptv-mini-card" key={x.id} whileHover={{ y: -3 }} {...e.tag(p)}>
              <img src={e.img(`${p}.image`, x.image)} alt="" loading="lazy" />
              <div><h3>{e.t(`${p}.title`, x.title)}</h3><p>{e.long(`${p}.body`, x.body)}</p></div>
            </motion.div>
          );
        })}
      </div>

      <SectionHead id="circleEvents" title="Upcoming Member Events" Icon={CalendarDays} />
      <div className="ptv-rail">
        {COMMUNITY_EVENTS.filter(ev => ev.circleOnly).map(ev => <EventCard key={ev.id} event={ev} ctx={ctx} />)}
      </div>

      <SectionHead id="circleGive" title="Member Giveaways" Icon={Gift} />
      <div className="ptv-giveaways">
        {CIRCLE_GIVEAWAYS.map(g => {
          const p = `playerstv.community.circle.giveaway.${g.id}`;
          return (
            <div className="ptv-giveaway" key={g.id} {...e.tag(p)}>
              <Gift size={16} />
              <div><h3>{e.t(`${p}.prize`, g.prize)}</h3><p>{e.t(`${p}.eligibility`, g.eligibility)}</p></div>
              <span>{e.t(`${p}.deadline`, `Ends ${g.deadline}`)}</span>
            </div>
          );
        })}
      </div>

      <SectionHead id="circleAlerts" title="First to Know" Icon={Bell} />
      <div className="ptv-alerts">
        {[
          { id: "popups", label: "Athlete pop-ups", body: "Get pinged when a pop-up is announced near you." },
          { id: "appearances", label: "Surprise appearances", body: "Last-minute notices for athlete appearances." },
          { id: "drops", label: "Special drops", body: "Gear and content drops before they go public." },
          { id: "events", label: "Event announcements", body: "New events and Circle nights as they're added." },
        ].map(a => (
          <label className="ptv-alert-row" key={a.id} {...e.tag(`playerstv.community.circle.alert.${a.id}`)}>
            <div><strong>{e.t(`playerstv.community.circle.alert.${a.id}.label`, a.label)}</strong><small>{e.t(`playerstv.community.circle.alert.${a.id}.body`, a.body)}</small></div>
            <input type="checkbox" checked={!!ctx.prefs.prefs.alerts[a.id]} onChange={ev => ctx.prefs.setAlert(a.id, ev.target.checked)} />
          </label>
        ))}
      </div>

      <SectionHead id="circleMe" title="My Membership" Icon={Crown} />
      <div className="ptv-membership">
        <div className="ptv-membership-status">
          <Crown size={18} />
          <div><strong>{member ? "Circle member" : "Not a member yet"}</strong><small>{member ? "Active on this device · sample record" : "Join to track benefits and reservations."}</small></div>
        </div>
        <ul className="ptv-membership-list">
          <li><Sparkles size={13} />Early access — {member ? "unlocked" : "locked"}</li>
          <li><CalendarDays size={13} />Saved experiences — {saved.length}</li>
          <li><Gift size={13} />Giveaway entries — {member ? 1 : 0}</li>
          <li><MapPin size={13} />Reservations — {ctx.prefs.prefs.rsvps.length}</li>
        </ul>
      </div>
      <DemoChip id="circle" />
    </div>
  );
}

export const ALL_GROUPS: (CommunityGroup | TeamGroup)[] = [...COMMUNITY_GROUPS, ...TEAM_GROUPS];
const isTeam = (g: CommunityGroup | TeamGroup): g is TeamGroup => "league" in g;
const WACO = { lat: 31.55, lng: -97.15, label: "Waco, TX" };

/** Where the fan is: starts at Waco (sample), switches to the device location when allowed. */
function useFanLocation() {
  const [loc, setLoc] = useState(WACO);
  const [busy, setBusy] = useState(false);
  const locate = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return;
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      pos => { setLoc({ lat: pos.coords.latitude, lng: pos.coords.longitude, label: "Your location" }); setBusy(false); },
      () => setBusy(false),
      { timeout: 8000, maximumAge: 600000 },
    );
  };
  return { loc, busy, locate };
}

function GroupMark({ group, size = 40 }: { group: CommunityGroup | TeamGroup; size?: number }) {
  const [broken, setBroken] = useState(false);
  if (isTeam(group) && group.logo && !broken) return <span className="ptv-team-mark logo" style={{ width: size, height: size }}><img src={group.logo} alt="" loading="lazy" onError={() => setBroken(true)} /></span>;
  if (isTeam(group)) return <span className="ptv-team-mark" style={{ width: size, height: size, fontSize: size * 0.3, background: `linear-gradient(145deg, ${group.color}, #050506)` }}>{group.abbr}</span>;
  if (group.id === "baylor") return <span className="ptv-team-mark logo" style={{ width: size, height: size }}><img src={group.image} alt="" /></span>;
  return <span className="ptv-team-mark muted" style={{ width: size, height: size }}>{group.id === "creators" ? <Camera size={size * 0.42} /> : <Users size={size * 0.42} />}</span>;
}

export function AthleteAvatar({ a, size = 56 }: { a: CommunityAthlete; size?: number }) {
  return a.image
    ? <img className="ptv-ath-avatar" src={a.image} alt="" style={{ width: size, height: size }} loading="lazy" />
    : <span className="ptv-ath-avatar ptv-ath-initials" style={{ width: size, height: size, fontSize: size * 0.34 }}>{initials(a.name)}</span>;
}

function AthleteChip({ a, ctx, km }: { a: CommunityAthlete; ctx: HubCtx; km?: number }) {
  return (
    <motion.button type="button" className="ptv-ath-chip" whileHover={{ y: -4 }} whileTap={{ scale: 0.96 }} onClick={() => ctx.onOpenAthlete(a.id)} aria-label={`Open ${a.name}`}>
      <span className="ptv-ath-photo"><AthleteAvatar a={a} size={62} /></span>
      <strong>{a.name.split(" ")[0]}<BadgeCheck size={12} /></strong>
      <small>{formatCount(a.followers)} followers</small>
      {km !== undefined && <em>{km < 50 ? "Near you" : `${formatCount(Math.round(km * 0.621))} mi`}</em>}
    </motion.button>
  );
}

export function GroupsScreen({ ctx }: { ctx: HubCtx }) {
  const e = useEditable();
  const { loc, busy, locate } = useFanLocation();
  const [query, setQuery] = useState("");
  const [league, setLeague] = useState<GroupLeague | "All">("All");
  const [limit, setLimit] = useState(8);
  const mine = ALL_GROUPS.filter(g => ctx.prefs.prefs.groups.includes(g.id));
  const near = useMemo(() => popularNear(loc, 6), [loc]);
  const athletes = useMemo(() => athletesNear(loc, 8), [loc]);
  const searching = query.trim().length > 0;
  const results = useMemo(() => {
    const pool = ALL_GROUPS.filter(g => league === "All" || (league === "Community" ? !isTeam(g) : isTeam(g) && g.league === league));
    // Closest first so a league filter still feels local; search ranks by size.
    const score = (g: CommunityGroup | TeamGroup) => isTeam(g) ? g.members / (1 + distanceKm(loc, g) / 60) : g.members;
    return searchGroups(pool, query).sort((x, y) => searching ? y.members - x.members : score(y) - score(x));
  }, [query, league, loc, searching]);
  // Default "Find Groups": a short curated list — community groups plus a few big national names not already nearby.
  const discover = useMemo(() => {
    const taken = new Set([...near.map(g => g.id), ...mine.map(g => g.id)]);
    const community = ALL_GROUPS.filter(g => !isTeam(g) && !taken.has(g.id));
    const national = TEAM_GROUPS.filter(g => !taken.has(g.id)).sort((x, y) => y.members - x.members).slice(0, 4);
    return [...community, ...national].slice(0, 6);
  }, [near, mine]);
  const list = searching || league !== "All" ? results : discover;
  const pick = (l: GroupLeague | "All") => { setLeague(l); setLimit(8); };

  return (
    <div className="ptv-screen ptv-groups">
      {!searching && league === "All" && <>
        <SectionHead id="groupsMine" title="My Groups" Icon={Users} />
        <div className="ptv-rail">
          {mine.length ? mine.map(g => <GroupCard key={g.id} group={g} ctx={ctx} />) : <p className="ptv-empty">Join a group below to see it here.</p>}
        </div>

        <div className="ptv-near-head">
          <SectionHead id="groupsNear" title="Popular Near You" Icon={MapPin} />
          <button type="button" className="ptv-locate" onClick={locate} disabled={busy}><LocateFixed size={12} />{busy ? "Locating…" : loc.label}</button>
        </div>
        <div className="ptv-rail">
          {near.length ? near.map(g => <GroupCard key={g.id} group={g} ctx={ctx} sub={g.km < 30 ? "In your city" : `${Math.round(g.km * 0.621)} mi`} />) : <p className="ptv-empty">No teams nearby yet — search below.</p>}
        </div>

        <SectionHead id="athletesNear" title="Athletes Near You" Icon={Star} />
        <div className="ptv-rail ptv-ath-rail">
          {athletes.map(a => <AthleteChip key={a.id} a={a} ctx={ctx} km={a.km} />)}
        </div>
      </>}

      <SectionHead id="groupsDiscover" title={searching ? `${results.length} ${results.length === 1 ? "result" : "results"}` : league === "All" ? "Find Groups" : `${league} Near You`} Icon={Globe2} />
      <div className="ptv-pad">
        <label className="ptv-search">
          <Search size={15} />
          <input value={query} onChange={ev => { setQuery(ev.target.value); setLimit(8); }} placeholder="Search any team or school" aria-label="Search groups" />
          {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search"><X size={14} /></button>}
        </label>
      </div>
      <div className="ptv-filters ptv-sub-filters" role="tablist">
        {(["All", ...GROUP_LEAGUES] as const).map(l => (
          <Button variant="ghost" role="tab" key={l} aria-selected={l === league} className={l === league ? "active" : ""} onClick={() => pick(l)}>{l === "All" ? "For You" : l}</Button>
        ))}
      </div>
      <div className="ptv-group-list">
        {list.slice(0, limit).map((g, i) => {
          const p = `playerstv.community.group.${g.id}`;
          const joined = ctx.prefs.isMember(g.id);
          return (
            <motion.div key={g.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.03, duration: 0.28 }}>
              <Button variant="ghost" className="ptv-group-row" {...e.tag(p, "playerstv.community.groups")} onClick={() => ctx.onOpenGroup(g.id)}>
                <GroupMark group={g} size={38} />
                <div><h3>{e.t(`${p}.name`, g.name)}</h3><p>{isTeam(g) ? `${g.league} · ${g.place} · ` : ""}{formatCount(g.members)} members</p></div>
                {joined ? <span className="ptv-joined"><Check size={11} />Joined</span> : <ChevronRight size={15} />}
              </Button>
            </motion.div>
          );
        })}
        {!list.length && <p className="ptv-empty">No groups match “{query}”.</p>}
        {list.length > limit && <Button variant="ghost" className="ptv-more" onClick={() => setLimit(l => l + 12)}>Show more</Button>}
      </div>
      <DemoChip id="groups" />
    </div>
  );
}

function GroupCard({ group, ctx, sub }: { group: CommunityGroup | TeamGroup; ctx: HubCtx; sub?: string }) {
  const e = useEditable();
  const p = `playerstv.community.group.${group.id}`;
  return (
    <motion.div className={`ptv-group-card ptv-group-reference${group.id === "baylor" ? " ptv-baylor" : ""}`} whileHover={{ y: -4 }} whileTap={{ scale: 0.97 }} {...e.tag(p, "playerstv.community.groups")}>
      <Button variant="ghost" type="button" onClick={() => ctx.onOpenGroup(group.id)} aria-label={`Open ${group.name}`}>
        {group.id === "baylor" ? <img className="ptv-baylor-mark" src={e.img(`${p}.image`, group.image)} alt="Baylor" loading="lazy" /> : isTeam(group) ? <span className="ptv-group-reference-logo"><GroupMark group={group} size={40} /></span> : <span className="ptv-group-reference-icon">{group.id === "creators" ? <Camera size={29} strokeWidth={1.5} /> : <Users size={29} strokeWidth={1.5} />}</span>}
        <div><h3>{e.t(`${p}.name`, group.name)}</h3><p><Users size={11} />{formatCount(group.members)}{sub ? ` · ${sub}` : ""}</p></div>
      </Button>
    </motion.div>
  );
}

export function AthleteProfile({ athlete, ctx, onClose }: { athlete: CommunityAthlete; ctx: HubCtx; onClose: () => void }) {
  const [following, setFollowing] = useState(false);
  const hosted = COMMUNITY_EVENTS.filter(ev => ev.athleteId === athlete.id);
  const nearby = COMMUNITY_EVENTS.filter(ev => !ev.athleteId && distanceKm(athlete, cityById(ev.cityId) ?? athlete) < 600).slice(0, 4);
  const team = athlete.teamGroupId ? TEAM_GROUPS.find(g => g.id === athlete.teamGroupId) : undefined;
  const similar = COMMUNITY_ATHLETES.filter(a => a.id !== athlete.id && a.sport === athlete.sport).slice(0, 6);
  const followers = athlete.followers + (following ? 1 : 0);
  return (
    <motion.div className="ptv-sheet ptv-ath-sheet" initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 26 }} transition={{ duration: 0.3, ease: [0.22, 0.8, 0.25, 1] }}>
      <div className="ptv-ath-cover">
        <img src={athlete.cover} alt="" />
        <Button variant="ghost" className="ptv-sheet-close" onClick={onClose} aria-label="Close profile"><ArrowLeft size={17} /></Button>
      </div>
      <div className="ptv-sheet-body">
        <div className="ptv-ath-top">
          <span className="ptv-ath-photo big"><AthleteAvatar a={athlete} size={92} /></span>
          <Button variant="ghost" className={following ? "ptv-rsvp on" : "ptv-rsvp"} onClick={() => setFollowing(v => !v)}>{following ? <><Check size={13} />Following</> : "Follow"}</Button>
        </div>
        <h1 className="ptv-ath-name">{athlete.name}<BadgeCheck size={18} /></h1>
        <p className="ptv-ath-handle">{athlete.handle} · {athlete.sport} · {athlete.team}</p>
        <p className="ptv-ath-place"><MapPin size={11} />{athlete.place}</p>
        <div className="ptv-ath-stats">
          <div><strong>{formatCount(followers)}</strong><small>Followers</small></div>
          <div><strong>{formatCount(athlete.following)}</strong><small>Following</small></div>
          <div><strong>{hosted.length}</strong><small>Events</small></div>
          <div><strong>{formatCount(athlete.posts)}</strong><small>Posts</small></div>
        </div>
        <p className="ptv-sheet-desc">{athlete.bio}</p>
        <div className="ptv-ath-highlights">{athlete.highlights.map(h => <span key={h}><Star size={10} />{h}</span>)}</div>

        <SectionHead id="athHosting" title="Hosting" Icon={CalendarDays} />
        <div className="ptv-rail">
          {hosted.length ? hosted.map(ev => <EventCard key={ev.id} event={ev} ctx={ctx} />) : <p className="ptv-empty">No hosted events announced yet — follow to get notified.</p>}
        </div>

        {team && <>
          <SectionHead id="athTeam" title="Fan Group" Icon={Users} />
          <div className="ptv-pad"><Button variant="ghost" className="ptv-group-row" onClick={() => ctx.onOpenGroup(team.id)}><GroupMark group={team} size={36} /><div><h3>{team.name}</h3><p>{formatCount(team.members)} members</p></div><ChevronRight size={15} /></Button></div>
        </>}

        {nearby.length > 0 && <>
          <SectionHead id="athNearby" title={`Fan Events Around ${athlete.place.split(",")[0]}`} Icon={MapPin} />
          <div className="ptv-rail">{nearby.map(ev => <EventCard key={ev.id} event={ev} ctx={ctx} />)}</div>
        </>}

        <SectionHead id="athSimilar" title="More Athletes" Icon={Sparkles} />
        <div className="ptv-rail ptv-ath-rail">{similar.map(a => <AthleteChip key={a.id} a={a} ctx={ctx} />)}</div>
        <DemoChip id="athlete" />
      </div>
    </motion.div>
  );
}

export function GroupDetails({ group, ctx, onClose }: { group: CommunityGroup | TeamGroup; ctx: HubCtx; onClose: () => void }) {
  const e = useEditable();
  const p = `playerstv.community.group.${group.id}`;
  const member = ctx.prefs.isMember(group.id);
  const team = isTeam(group) ? group : null;
  const events = useMemo(() => team
    ? [...COMMUNITY_EVENTS].sort((a, b) => distanceKm(team, cityById(a.cityId) ?? team) - distanceKm(team, cityById(b.cityId) ?? team)).slice(0, 4)
    : COMMUNITY_EVENTS.filter(ev => ev.cityId === "waco" || ev.circleOnly).slice(0, 4), [team]);
  const groupAthletes = useMemo(() => athletesNear(team ?? WACO, 6), [team]);
  const feed = [
    { id: "pinned", author: "PlayersTV team", text: "Welcome — introduce yourself and tell us the game you never miss.", pinned: true },
    { id: "p2", author: "Community member", text: "Watch party tonight? Bringing the good snacks." },
    { id: "p3", author: "Community member", text: "Loved the last episode — the athlete Q&A at the end was the best part." },
  ];

  return (
    <motion.div className="ptv-sheet" initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 26 }} transition={{ duration: 0.3, ease: [0.22, 0.8, 0.25, 1] }}>
      <div className={`ptv-sheet-cover${group.id === "baylor" ? " ptv-baylor-cover" : ""}${team ? " ptv-team-cover" : ""}`} style={team ? { ["--team" as string]: team.color } : undefined}>
        {team ? (team.logo ? <span className="ptv-team-cover-logo"><GroupMark group={team} size={120} /></span> : <span className="ptv-team-cover-mark">{team.abbr}</span>) : <img src={e.img(`${p}.image`, group.image)} alt="" />}
        <Button variant="ghost" className="ptv-sheet-close" onClick={onClose} aria-label="Close group"><ArrowLeft size={17} /></Button>
      </div>
      <div className="ptv-sheet-body">
        <h1>{e.t(`${p}.name`, group.name)}</h1>
        <p className="ptv-sheet-desc">{e.long(`${p}.blurb`, group.blurb)}</p>
        <div className="ptv-group-meta"><Users size={13} />{formatCount(group.members)} members{team ? ` · ${team.league} · ${team.place}` : ""} · sample count</div>
        <Button variant="ghost" className={member ? "ptv-rsvp on full" : "ptv-rsvp full"} onClick={() => ctx.prefs.toggleGroup(group.id)}>
          {member ? <Check size={14} /> : null}{member ? "Leave group" : "Join group"}
        </Button>

        <SectionHead id="groupFeed" title="Discussion" Icon={MessageCircle} />
        <div className="ptv-feed">
          {feed.map(post => (
            <div className={post.pinned ? "ptv-post pinned" : "ptv-post"} key={post.id}>
              <span className="ptv-post-avatar"><Users size={13} /></span>
              <div><strong>{post.author}</strong>{post.pinned && <em>Pinned</em>}<p>{post.text}</p></div>
            </div>
          ))}
        </div>

        <SectionHead id="groupEvents" title="Upcoming Group Events" Icon={CalendarDays} />
        <div className="ptv-rail">
          {events.map(ev => <EventCard key={ev.id} event={ev} ctx={ctx} />)}
        </div>

        <SectionHead id="groupMedia" title="Photos & Videos" Icon={Play} />
        <div className="ptv-media-row">
          {COMMUNITY_EVENTS.slice(0, 4).map(ev => <img key={ev.id} src={ev.image} alt="" loading="lazy" />)}
        </div>

        <SectionHead id="groupAthletes" title="Featured Athletes" Icon={Star} />
        <div className="ptv-athletes">
          {groupAthletes.map(a => (
            <button type="button" className="ptv-athlete" key={a.id} onClick={() => ctx.onOpenAthlete(a.id)}><AthleteAvatar a={a} size={34} /><div><strong>{a.name}</strong><small>{a.team} · {formatCount(a.followers)} followers</small></div><ChevronRight size={14} /></button>
          ))}
        </div>

        <SectionHead id="groupRules" title="Community Guidelines" Icon={ShieldCheck} />
        <ul className="ptv-rules">
          <li>Keep it about the game, the culture and each other.</li>
          <li>No harassment, hate or spam — posts can be reported.</li>
          <li>Credit athletes and PlayersTV for official media.</li>
        </ul>
        <DemoChip id="groupDetail" />
      </div>
    </motion.div>
  );
}
