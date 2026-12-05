import * as React from "react";
import { dailyLineup, currentSlotIndex, fmtHour, GUIDE_BLOCK_HOURS, type GuideShow } from "@/lib/playersTvLiveGuide";
import { usePreviewStatic } from "@/components/experience/previewMode";
import ptvSizzle from "@/assets/videos/playerstv_sizzle.mp4.asset.json";
import ptvSizzlePoster from "@/assets/videos/playerstv_sizzle_poster.jpg.asset.json";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Bell, ChevronRight, ExternalLink, Home, Newspaper, Play, Radio, Tv, User, Users, X, Check, MessageCircle, Star, Globe, LogOut, Crown } from "lucide-react";
import { PLAYERSTV_VIDEOS } from "@/lib/playersTvVideos";
import { Button } from "@/components/ui/button";
import type { ExperienceConfig, ExperiencePageKeyName } from "@/lib/experienceConfig";
import { PLAYERSTV_CONTENT, PLAYERSTV_MEDIA } from "@/lib/playersTvContent";
import { withPlayersCircleTab } from "@/lib/playersTvTemplate";
import { useEditable } from "./EditableContent";
import { FanLiveExperience, type useFanLiveState } from "./FanLiveExperience";
import { useFanAppSession } from "@/lib/fanAppSession";
import { CommunityHub, preloadCommunityGlobe } from "./community/PlayersTvCommunity";
import { readPendingRsvp } from "@/lib/circleEvents/pendingRsvp";
import "@fontsource/bebas-neue/400.css";
import "./playerstv-experience.css";
import playersCircleLogo from "@/assets/players_circle_logo.png.asset.json";

type Props = { experience: ExperienceConfig; pageKey: ExperiencePageKeyName; onNavigate: (key: ExperiencePageKeyName) => void; onCta: () => void; liveState: ReturnType<typeof useFanLiveState> };

function Brand() {
  const e = useEditable();
  return <img src={e.img("playerstv.brand.logo", playersCircleLogo.url)} alt={e.t("playerstv.brand.name", "Players Circle")} />;
}

function Hero({ kind, title, description, image }: { kind: string; title: string; description: string; image: string }) {
  const e = useEditable();
  return <section className="ptv-hero" {...e.tag(`playerstv.${kind}.hero`)}><img src={e.img(`playerstv.${kind}.hero.image`, image)} alt="" /><div className="ptv-hero-copy"><span className="ptv-eyebrow">{e.t(`playerstv.${kind}.hero.eyebrow`, "PLAYERS. CULTURE. CONNECTION.")}</span><h1>{e.t(`playerstv.${kind}.hero.title`, title)}</h1><p>{e.long(`playerstv.${kind}.hero.description`, description)}</p></div></section>;
}

function Landing({ onCta }: Pick<Props, "experience" | "onCta">) {
  const e = useEditable();
  const previewStatic = usePreviewStatic();
  const perks = [
    { id: "follow", Icon: Users, title: "FOLLOW", sub: "Your favorite athletes" },
    { id: "exclusive", Icon: Play, title: "EXCLUSIVE", sub: "Content & behind the scenes" },
    { id: "connect", Icon: MessageCircle, title: "CONNECT", sub: "With a global fan community" },
    { id: "updated", Icon: Star, title: "STAY UPDATED", sub: "News, highlights & more" },
  ];
  return <div className="ptv-app ptv-land"><div className="ptv-scroll">
    <section className="ptv-land-hero">{previewStatic ? <img className="ptv-land-img ptv-land-poster" src={e.img("playerstv.landing.image", ptvSizzlePoster.url)} alt="PlayersTV sizzle reel" /> : <video className="ptv-land-img" src={e.link("playerstv.landing.video", ptvSizzle.url)} poster={e.img("playerstv.landing.image", ptvSizzlePoster.url)} autoPlay muted loop playsInline preload="metadata" aria-label="PlayersTV sizzle reel" />}<div className="ptv-land-shade" /></section>
    <section className="ptv-land-copy" {...e.tag("playerstv.landing.copy")}>
      <div className="ptv-land-logo"><Brand /></div>
      <p className="ptv-land-tag">{e.t("playerstv.landing.eyebrow", "THE FAN APP FOR A BIGGER GAME")}</p>
      <Button className="ptv-land-cta" onClick={onCta}>{e.t("playerstv.landing.button", "JOIN THE COMMUNITY")}<ChevronRight size={16} /></Button>
      <small className="ptv-land-note">{e.t("playerstv.landing.note", "Free to join. By joining you agree to receive occasional updates.")}</small>
      <div className="ptv-land-perks">{perks.map((p, i) => <div key={p.id} style={{ animationDelay: `${0.9 + i * 0.12}s` }} {...e.tag(`playerstv.landing.perk.${p.id}`)}><p.Icon size={20} /><strong>{e.t(`playerstv.landing.perk.${p.id}.title`, p.title)}</strong><span>{e.t(`playerstv.landing.perk.${p.id}.sub`, p.sub)}</span></div>)}</div>
      <div className="ptv-land-links">{[
        { id: "website", label: "PlayersTV.com", sub: "Official website", url: "https://playerstv.com/", Icon: Globe },
        { id: "watch", label: "Watch PlayersTV Live", sub: "The athlete-owned network", url: PLAYERSTV_CONTENT.watchUrl, Icon: Radio },
        { id: "plus", label: "PlayersTV+", sub: "Stream original shows", url: "https://playerstv.com/ptvplus", Icon: Tv },
        { id: "newsroom", label: "Newsroom", sub: "Latest stories & announcements", url: "https://playerstv.com/newsroom/", Icon: Newspaper },
        { id: "youtube", label: "YouTube", sub: "@PlayersTV_", url: "https://www.youtube.com/@PlayersTV_", Icon: Play },
        { id: "instagram", label: "Instagram", sub: "@playerstv", url: "https://www.instagram.com/playerstv/", Icon: Users },
        { id: "about", label: "Who We Are", sub: "Our mission & story", url: PLAYERSTV_CONTENT.aboutUrl, Icon: Star },
      ].map(l => { const p = `playerstv.landing.link.${l.id}`; const url = e.link(`${p}.url`, l.url); let host = ""; try { host = new URL(url).hostname.replace(/^www\./, ""); } catch { host = ""; } return e.show(`${p}.show`) ? <a key={l.id} href={url} target="_blank" rel="noreferrer" {...e.tag(p)}><div className="ptv-live-shot"><img src={e.img(`${p}.image`, `https://api.microlink.io/?url=${encodeURIComponent(url)}&screenshot=true&meta=false&embed=screenshot.url`)} alt="" loading="lazy" />{host && <span className="ptv-live-host"><img src={`https://www.google.com/s2/favicons?domain=${host}&sz=64`} alt="" />{host}</span>}</div><div className="ptv-live-meta"><span className="ptv-land-link-ic"><l.Icon size={16} /></span><div><strong>{e.t(`${p}.label`, l.label)}</strong><small>{e.t(`${p}.sub`, l.sub)}</small></div><ExternalLink size={14} /></div></a> : null; })}</div>
      <p className="ptv-land-foot">{e.t("playerstv.landing.footer", "ATHLETES. FANS. A BIGGER GAME.")}</p><i className="ptv-land-line" />
    </section>
  </div></div>;
}

function Joined({ onCta }: Pick<Props, "onCta">) {
  const e = useEditable();
  const bits = Array.from({ length: 28 }, (_, i) => i);
  return <div className="ptv-app ptv-joined"><img className="ptv-joined-bg" src={e.img("playerstv.joined.image", PLAYERSTV_MEDIA.joined)} alt="" /><div className="ptv-joined-shade" />
    <div className="ptv-confetti" aria-hidden="true">{bits.map(i => <span key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 7) * 0.12}s`, animationDuration: `${2.2 + (i % 5) * 0.35}s` }} className={i % 3 ? "" : "alt"} />)}</div>
    <div className="ptv-joined-copy" {...e.tag("playerstv.joined")}>
      <div className="ptv-joined-badge"><span className="ptv-ring" /><span className="ptv-ring r2" /><Check size={40} strokeWidth={3} /></div>
      <p className="ptv-eyebrow">{e.t("playerstv.joined.eyebrow", "WELCOME TO THE COMMUNITY")}</p>
      <h1>{e.t("playerstv.joined.headline", "YOU'RE IN.")}</h1>
      <p className="ptv-joined-body">{e.long("playerstv.joined.body", "Original shows, athlete stories and culture — all in one place. Your bigger game starts now.")}</p>
      <Button className="ptv-land-cta" onClick={onCta}>{e.t("playerstv.joined.button", "ENTER PLAYERSTV")}<ArrowRight size={16} /></Button>
    </div></div>;
}

function HomePage({ onNavigate, onPlay }: Pick<Props, "onNavigate"> & { onPlay: (id: string) => void }) {
  const e = useEditable();
  const [slide, setSlide] = useState(0);
  const items = [
    { id: "live", title: "PLAYERS TV. LIVE NOW.", label: "Watch live", eyebrow: "ON AIR · 24/7 NETWORK", image: PLAYERSTV_MEDIA.hero, page: "live" },
    { id: "watch", title: "THE PLAYERS. ON AIR.", label: "Watch PlayersTV", eyebrow: "THE ATHLETE-OWNED NETWORK", image: PLAYERSTV_MEDIA.broadcast, page: "live" },
    { id: "shows", title: "LIFE BEYOND THE GAME", label: "Explore the shows", eyebrow: "PLAYERS TV ORIGINALS", image: PLAYERSTV_MEDIA.showBanner, page: "videos" },
    { id: "news", title: "THE STORIES THAT MOVE US", label: "Read the latest", eyebrow: "CULTURE. BUSINESS. COMMUNITY.", image: PLAYERSTV_CONTENT.news[0]?.image ?? PLAYERSTV_MEDIA.hero, page: "news" },
  ];
  const slides = e.order("playerstv.home.slides", items, s => `playerstv.home.${s.id}`).filter(s => e.show(`playerstv.home.${s.id}.show`));
  useEffect(() => { if (!slides.length || false) return; const t = window.setInterval(() => setSlide(v => (v + 1) % slides.length), 5000); return () => window.clearInterval(t); }, [slides.length]);
  const cards = [
    { id: "shows", title: "ORIGINAL\nSHOWS", page: "videos", image: PLAYERSTV_CONTENT.shows[1]?.image ?? PLAYERSTV_MEDIA.hero, Icon: Play },
    { id: "news", title: "LATEST NEWS\n& CULTURE", page: "news", image: PLAYERSTV_CONTENT.news[0]?.image ?? PLAYERSTV_MEDIA.hero, Icon: Newspaper },
    { id: "live", title: "WATCH\nPLAYERS TV", page: "live", image: PLAYERSTV_MEDIA.hero, Icon: Radio },
    { id: "community", title: "PLAYERS TV\nCOMMUNITY", page: "foundation", image: PLAYERSTV_MEDIA.about, Icon: Users },
  ];
  const index = slide % Math.max(1, slides.length);
  return <><div className="ptv-welcome"><span className="ptv-eyebrow">{e.t("playerstv.home.eyebrow", "WELCOME TO THE CIRCLE")}</span><h1>{e.t("playerstv.home.title", "YOUR WORLD.")} <span>{e.t("playerstv.home.highlight", "YOUR PLAYERS.")}</span></h1></div>{slides.length > 0 && <section className="ptv-carousel" aria-label="Featured PlayersTV content"><div className="ptv-track" style={{ transform: `translateX(-${index * 100}%)` }}>{slides.map(s => { const p = `playerstv.home.${s.id}`; return <Button variant="ghost" className="ptv-slide" key={s.id} {...e.tag(p, "playerstv.home.slides")} onClick={() => onNavigate(s.page)} tabIndex={slides[index]?.id === s.id ? 0 : -1}><img src={e.img(`${p}.image`, s.image)} alt="" />{s.id === "live" && <LiveSlideVideo />}{s.id === "live" && <span className="ptv-live-badge"><i />{e.t(`${p}.badge`, "LIVE")}</span>}<div className="ptv-slide-copy"><p className="ptv-eyebrow">{e.t(`${p}.eyebrow`, s.eyebrow)}</p><h2>{e.t(`${p}.title`, s.title)}</h2><span>{e.t(`${p}.button`, s.label)}<ArrowRight size={13} /></span></div></Button>; })}</div><div className="ptv-dots">{slides.map((s, i) => <Button key={s.id} className="ptv-dot" aria-label={`Featured slide ${i + 1}`} aria-pressed={index === i} onClick={() => setSlide(i)} />)}</div></section>}<div className="ptv-section-heading"><h2>{e.t("playerstv.home.exploreTitle", "INSIDE PLAYERS TV")}</h2></div><section className="ptv-grid">{e.order("playerstv.home.cards", cards, c => `playerstv.home.card.${c.id}`).map(c => { const p = `playerstv.home.card.${c.id}`; return e.show(`${p}.show`) ? <Button variant="ghost" key={c.id} className="ptv-tile" {...e.tag(p, "playerstv.home.cards")} onClick={() => onNavigate(c.page)}><img src={e.img(`${p}.image`, c.image)} alt="" /><div><h2>{e.long(`${p}.title`, c.title)}</h2><c.Icon size={17} /></div></Button> : null; })}</section><div className="ptv-section-heading"><h2>{e.t("playerstv.home.showsTitle", "THE ORIGINALS")}</h2><Button variant="ghost" className="ptv-text-link" onClick={() => onNavigate("videos")}>{e.t("playerstv.home.allShows", "View all")}<ChevronRight size={12} /></Button></div><ShowsRail onPlay={onPlay} /></>;
}

const RAIL_PRIORITY = ["health-is-wealth","front-office","hbcu-hometown-heroes","the-chiney-show","family-business","aerial-view-with-aerial-powers","vino-talk","breathe-through-it","chef-ballers","level-up","the-lowe-point-with-chaunt-lowe","photographic-memories","drive-dreams","long-game","easy-buckets","family-first","sneaker-lounge"];
/** Official PlayersTV YouTube video for each show, played in-app from the Originals rail. */
const SHOW_VIDEOS: Record<string, string> = {
  "family-business": "trCO9wllyYc", "health-is-wealth": "Ks2tQSOB9y0", "easy-buckets": "ppd14QhoZgo", "breathe-through-it": "S_lZlR_vkHo",
  "aerial-view-with-aerial-powers": "iaTtdwdJXtw", "the-lowe-point-with-chaunt-lowe": "g2kYw4nVo_Y", "front-office": "3-_ioUrN55c",
  "hbcu-hometown-heroes": "K-wdNLBjS38", "the-chiney-show": "FDKcNTWEgS4", "vino-talk": "Mr_NgBJvQXs", "chef-ballers": "AqF2lW35uZQ",
  "drive-dreams": "Zjbz3mTa6yQ", "level-up": "Mu7IbtSCsRk", "long-game": "iqLz3FmbIpY", "photographic-memories": "sBQDdAaJ3r0",
  "family-first": "4BeNCXDpgC0", "sneaker-lounge": "ud-hfkM8tP4",
};
function ShowsRail({ onPlay }: { onPlay: (id: string) => void }) {
  const e = useEditable();
  const ref = useRef<HTMLDivElement>(null);
  const rank = (id: string) => { const r = RAIL_PRIORITY.indexOf(id); return r === -1 ? 99 : r; };
  const shows = [...PLAYERSTV_CONTENT.shows].sort((a, b) => rank(a.id) - rank(b.id));
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (false) return;
    // Duplicate the cards once so the leftward flow can wrap with no visible jump.
    const originals = [...el.querySelectorAll<HTMLElement>(".ptv-rail-card")];
    originals.forEach(c => {
      const clone = c.cloneNode(true) as HTMLElement;
      clone.setAttribute("aria-hidden", "true");
      clone.setAttribute("tabindex", "-1");
      clone.style.pointerEvents = "none";
      el.appendChild(clone);
    });
    let loopWidth = 0;
    const measure = () => {
      loopWidth = originals.reduce((w, c) => w + c.offsetWidth, 0) + Math.max(0, originals.length - 1) * 10;
    };
    measure();
    let paused = false;
    // Track position as a float: iOS rounds small scrollLeft steps away, which froze the rail on phones.
    let pos = el.scrollLeft;
    let raf = 0;
    let last = 0;
    let resumeTimer = 0;
    const SPEED = 30; // px per second — about one show every 6 seconds
    const tick = (now: number) => {
      raf = window.requestAnimationFrame(tick);
      if (!last) { last = now; return; }
      const dt = Math.min(64, now - last) / 1000;
      last = now;
      if (!paused && loopWidth > 0) {
        if (!loopWidth) measure();
        pos += SPEED * dt;
        while (pos >= loopWidth) pos -= loopWidth;
        el.scrollLeft = pos;
      }
    };
    raf = window.requestAnimationFrame(tick);
    const pause = () => { paused = true; window.clearTimeout(resumeTimer); };
    const resume = () => { paused = false; last = 0; measure(); pos = el.scrollLeft; while (loopWidth > 0 && pos >= loopWidth) pos -= loopWidth; };
    const deferResume = (ms: number) => { window.clearTimeout(resumeTimer); resumeTimer = window.setTimeout(resume, ms); };
    const onLeave = () => deferResume(800);
    const onTouchEnd = () => deferResume(1800);
    // Manual scrolling (wheel/trackpad) stays available while paused; the flow
    // only resumes once the pointer leaves the rail, so hover keeps it frozen.
    const onWheel = () => { paused = true; window.clearTimeout(resumeTimer); };
    const onEnter = (ev: PointerEvent) => { if (ev.pointerType === "mouse") pause(); };
    const onPLeave = (ev: PointerEvent) => { if (ev.pointerType === "mouse") onLeave(); };
    el.addEventListener("pointerenter", onEnter);
    el.addEventListener("pointerleave", onPLeave);
    el.addEventListener("touchcancel", onTouchEnd, { passive: true });
    el.addEventListener("touchstart", pause, { passive: true });
    el.addEventListener("touchend", onTouchEnd, { passive: true });
    el.addEventListener("wheel", onWheel, { passive: true });
    const onResize = () => measure();
    window.addEventListener("resize", onResize);
    return () => {
      window.cancelAnimationFrame(raf); window.clearTimeout(resumeTimer); window.removeEventListener("resize", onResize);
      el.removeEventListener("pointerenter", onEnter); el.removeEventListener("pointerleave", onPLeave); el.removeEventListener("touchcancel", onTouchEnd);
      el.removeEventListener("touchstart", pause); el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("wheel", onWheel);
    };
  }, []);
  return <div className="ptv-show-rail" ref={ref}>{e.order("playerstv.shows", shows, s => `playerstv.shows.${s.id}`).map(s => { const p = `playerstv.shows.${s.id}`; return e.show(`${p}.show`) ? <button type="button" key={s.id} className="ptv-show ptv-rail-card" {...e.tag(p, "playerstv.shows")} onClick={() => onPlay(e.t(`${p}.video`, SHOW_VIDEOS[s.id] ?? PLAYERSTV_VIDEOS[0].id))} aria-label={`Play ${s.title}`}><div className="ptv-rail-media ptv-guide-img"><img className="ptv-guide-blur" src={e.img(`${p}.image`, s.image)} alt="" aria-hidden="true" /><img className="ptv-guide-main" src={e.img(`${p}.image`, s.image)} alt={e.t(`${p}.imageAlt`, s.title)} loading="lazy" /><span className="ptv-rail-play"><Play size={16} fill="currentColor" /></span></div><h2>{e.t(`${p}.title`, s.title)}</h2><p>{e.long(`${p}.description`, s.description)}</p></button> : null; })}</div>;
}

function Shows({ limit, filter = "ALL" }: { limit?: number; filter?: string }) {
  const e = useEditable();
  const shows = PLAYERSTV_CONTENT.shows.filter(s => filter === "ALL" || s.category === filter).slice(0, limit);
  return <div className="ptv-show-grid">{e.order("playerstv.shows", shows, s => `playerstv.shows.${s.id}`).map(s => { const p = `playerstv.shows.${s.id}`; return e.show(`${p}.show`) ? <a key={s.id} className="ptv-show" {...e.tag(p, "playerstv.shows")} href={e.link(`${p}.link`, s.url)} target="_blank" rel="noreferrer"><img src={e.img(`${p}.image`, s.image)} alt={e.t(`${p}.imageAlt`, s.title)} /><h2>{e.t(`${p}.title`, s.title)}</h2><p>{e.long(`${p}.description`, s.description)}</p></a> : null; })}</div>;
}

const thumb = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
const fmtViews = (n: number) => n >= 1e6 ? `${(n / 1e6).toFixed(1)}M views` : n >= 1e3 ? `${Math.round(n / 1e3)}K views` : `${n} views`;
const fmtDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

function Player({ id, onClose }: { id: string; onClose: () => void }) {
  const v = PLAYERSTV_VIDEOS.find(x => x.id === id);
  return <div className="ptv-player" role="dialog" aria-label="Video player"><div className="ptv-player-bar"><Button variant="ghost" className="ptv-icon" aria-label="Close video" onClick={onClose}><X size={20} /></Button></div><div className="ptv-player-frame"><iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0&modestbranding=1`} title={v?.title ?? "PlayersTV video"} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen /></div>{v && <div className="ptv-player-copy"><h2>{v.title}</h2><p>{fmtViews(v.views)} · {fmtDate(v.published)}</p></div>}</div>;
}

function PageHero({ kind, lines, tag, sub, image }: { kind: string; lines: string[]; tag?: string; sub: string; image: string }) {
  const e = useEditable();
  const ls = e.long(`playerstv.${kind}.hero.title`, lines.join("\n")).split("\n").filter(Boolean);
  const t = e.t(`playerstv.${kind}.hero.tagline`, tag ?? "");
  return <section className="ptv-page-hero" {...e.tag(`playerstv.${kind}.hero`)}><img src={e.img(`playerstv.${kind}.hero.image`, image)} alt="" /><div><h1>{ls.map((l, i) => <span key={`${l}-${i}`} className={i % 2 ? "alt" : ""}>{l}</span>)}</h1>{t ? <h3>{t}</h3> : null}<p>{e.long(`playerstv.${kind}.hero.description`, sub)}</p></div></section>;
}

function Filters({ values, value, onChange }: { values: string[]; value: string; onChange: (v: string) => void }) {
  return <div className="ptv-filters" role="tablist">{values.map(v => <Button variant="ghost" role="tab" key={v} aria-selected={v === value} className={v === value ? "active" : ""} onClick={() => onChange(v)}>{v}</Button>)}</div>;
}

function Videos({ onPlay }: { onPlay: (id: string) => void }) {
  const e = useEditable();
  const [filter, setFilter] = useState("LATEST");
  const list = filter === "MOST VIEWED" ? [...PLAYERSTV_VIDEOS].sort((a, b) => b.views - a.views) : PLAYERSTV_VIDEOS;
  return <><PageHero kind="videos" lines={["Players", "TV"]} tag="The Official Video Hub" sub="Original shows. Real athletes. Watch every episode right here." image={PLAYERSTV_MEDIA.landing} /><div className="ptv-pad"><Filters values={["LATEST", "MOST VIEWED"]} value={filter} onChange={setFilter} /><div className="ptv-list">{e.order("playerstv.videos.list", list, v => `playerstv.videos.${v.id}`).map(v => { const p = `playerstv.videos.${v.id}`; if (!e.show(`${p}.show`)) return null; return <button type="button" className="ptv-row" key={v.id} {...e.tag(p, "playerstv.videos.list")} onClick={() => onPlay(v.id)}><div className="ptv-thumb"><img src={e.img(`${p}.thumbnail`, thumb(v.id))} alt="" loading="lazy" /><Play size={14} fill="currentColor" /></div><div><h2>{e.t(`${p}.title`, v.title)}</h2><p>{e.t(`${p}.details`, `${fmtViews(v.views)} · ${fmtDate(v.published)}`)}</p></div></button>; })}</div></div></>;
}

function News() {
  const e = useEditable();
  return <><Hero kind="news" title="NEWS & CULTURE" description="The latest stories from the PlayersTV newsroom." image={PLAYERSTV_CONTENT.news[0]?.image ?? PLAYERSTV_MEDIA.hero} /><div className="ptv-news">{e.order("playerstv.news", PLAYERSTV_CONTENT.news, s => `playerstv.news.${s.id}`).map(s => { const p = `playerstv.news.${s.id}`; return e.show(`${p}.show`) ? <a className="ptv-story" key={s.id} {...e.tag(p, "playerstv.news")} href={e.link(`${p}.link`, s.url)} target="_blank" rel="noreferrer"><img src={e.img(`${p}.image`, s.image)} alt="" /><div><span className="ptv-eyebrow">{e.t(`${p}.category`, s.category)}</span><h2>{e.t(`${p}.title`, s.title)}</h2><small>{e.t(`${p}.date`, s.date)}</small></div></a> : null; })}</div></>;
}

function Social({ onPlay, onNavigate }: { onPlay: (id: string) => void; onNavigate: Props["onNavigate"] }) {
  const e = useEditable();
  const [filter, setFilter] = useState("YOUTUBE");
  return <><PageHero kind="social" lines={["Stay", "Connected", "Stay", "Locked In"]} sub="Every episode, story and update from across the PlayersTV world." image={PLAYERSTV_MEDIA.landing} /><div className="ptv-pad"><Filters values={["YOUTUBE", "NEWSROOM", "FOLLOW", "LIVE"]} value={filter} onChange={v => v === "LIVE" ? onNavigate("live") : setFilter(v)} />
    {filter === "YOUTUBE" ? <div className="ptv-social-grid">{e.order("playerstv.social.youtube", PLAYERSTV_VIDEOS, v => `playerstv.social.yt.${v.id}`).map(v => { const p = `playerstv.social.yt.${v.id}`; return e.show(`${p}.show`) ? <button type="button" key={v.id} {...e.tag(p, "playerstv.social.youtube")} onClick={() => onPlay(v.id)} aria-label={v.title}><img src={e.img(`${p}.image`, thumb(v.id))} alt="" loading="lazy" /><Play size={14} fill="currentColor" /></button> : null; })}</div>
    : filter === "NEWSROOM" ? <div className="ptv-social-feed">{e.order("playerstv.social.news", PLAYERSTV_CONTENT.news, n => `playerstv.social.news.${n.id}`).map(n => { const p = `playerstv.social.news.${n.id}`; return e.show(`${p}.show`) ? <article key={n.id} {...e.tag(p, "playerstv.social.news")}><header><img src={PLAYERSTV_MEDIA.logo} alt="" /><div><strong>PlayersTV</strong><small>@playerstv · {fmtDate(n.date)}</small></div></header><p>{e.long(`${p}.text`, n.title)}</p><img src={e.img(`${p}.image`, n.image)} alt="" loading="lazy" /></article> : null; })}</div>
    : <div className="ptv-socials">{e.order("playerstv.socials", PLAYERSTV_CONTENT.socials, s => `playerstv.socials.${s.id}`).map(s => { const p = `playerstv.socials.${s.id}`; return e.show(`${p}.show`) ? <a key={s.id} {...e.tag(p, "playerstv.socials")} href={e.link(`${p}.link`, s.url)} target="_blank" rel="noreferrer"><Users size={22} /><div><h2>{e.t(`${p}.title`, s.title)}</h2><p>{e.t(`${p}.handle`, s.handle)}</p></div><ExternalLink size={15} /></a> : null; })}</div>}
  </div></>;
}

const PTV_LIVE_FEED = "https://linear-656.frequency.stream/dist/playerstv/656/hls/master/playlist.m3u8";

function LiveSlideVideo() {
  const e = useEditable();
  const previewStatic = usePreviewStatic();
  const ref = React.useRef<HTMLVideoElement>(null);
  const [on, setOn] = React.useState(false);
  const src = e.link("playerstv.live.feed", PTV_LIVE_FEED);
  React.useEffect(() => {
    const v = ref.current; if (!v || previewStatic) return;
    let hls: { destroy: () => void } | null = null; let dead = false;
    const onPlay = () => setOn(true);
    v.addEventListener("playing", onPlay);
    if (v.canPlayType("application/vnd.apple.mpegurl")) { v.src = src; v.play().catch(() => {}); }
    else import("hls.js").then(({ default: Hls }) => {
      if (dead || !Hls.isSupported()) return;
      const h = new Hls({ lowLatencyMode: true }); hls = h;
      h.loadSource(src); h.attachMedia(v);
      h.on(Hls.Events.MANIFEST_PARSED, () => { v.play().catch(() => {}); });
    });
    return () => { dead = true; v.removeEventListener("playing", onPlay); hls?.destroy(); };
  }, [src, previewStatic]);
  if (previewStatic) return null;
  return <video ref={ref} className={`ptv-slide-live${on ? " is-on" : ""}`} muted autoPlay playsInline loop aria-hidden="true" />;
}

function LiveFeed() {
  const e = useEditable();
  const previewStatic = usePreviewStatic();
  const ref = React.useRef<HTMLVideoElement>(null);
  const [state, setState] = React.useState<"loading" | "playing" | "error">("loading");
  const src = e.link("playerstv.live.feed", PTV_LIVE_FEED);
  const poster = e.img("playerstv.live.hero.image", PLAYERSTV_MEDIA.hero);
  React.useEffect(() => {
    const v = ref.current; if (!v || previewStatic) return;
    let hls: { destroy: () => void } | null = null; let dead = false;
    setState("loading");
    const onPlay = () => setState("playing");
    v.addEventListener("playing", onPlay);
    if (v.canPlayType("application/vnd.apple.mpegurl")) { v.src = src; v.play().catch(() => {}); }
    else import("hls.js").then(({ default: Hls }) => {
      if (dead) return;
      if (!Hls.isSupported()) { setState("error"); return; }
      const h = new Hls({ lowLatencyMode: true }); hls = h;
      h.on(Hls.Events.ERROR, (_ev, d) => { if (d.fatal) setState("error"); });
      h.loadSource(src); h.attachMedia(v);
      h.on(Hls.Events.MANIFEST_PARSED, () => { v.play().catch(() => {}); });
    });
    return () => { dead = true; v.removeEventListener("playing", onPlay); hls?.destroy(); };
  }, [src, previewStatic]);
  return <section className="ptv-livefeed" {...e.tag("playerstv.live.hero")}>
    <div className="ptv-livefeed-frame">
      {previewStatic ? <img src={poster} alt="" /> : <video ref={ref} poster={poster} muted autoPlay playsInline controls aria-label="PlayersTV live stream" />}
      {state !== "playing" && <div className="ptv-livefeed-status">{state === "error" ? e.t("playerstv.live.offline", "Stream is reconnecting…") : <span className="ptv-livefeed-spin" />}</div>}
      <span className="ptv-livefeed-badge"><i />{e.t("playerstv.live.badge", "LIVE")}</span>
    </div>
    <div className="ptv-livefeed-copy">
      <span className="ptv-eyebrow">{e.t("playerstv.live.hero.eyebrow", "ON AIR · 24/7 NETWORK")}</span>
      <h1>{e.t("playerstv.live.hero.title", "PLAYERS TV LIVE")}</h1>
      <p>{e.long("playerstv.live.hero.description", "The athlete-owned network, streaming now. Tap for sound.")}</p>
    </div>
  </section>;
}

function useNow() {
  const [now, setNow] = React.useState<Date | null>(null);
  React.useEffect(() => { setNow(new Date()); const t = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(t); }, []);
  return now;
}

function LiveGuide({ onPlay }: { onPlay?: () => void }) {
  const e = useEditable();
  const now = useNow();
  if (!now) return <div className="ptv-guide ptv-guide-skel" />;
  const lineup = dailyLineup(PLAYERSTV_CONTENT.shows as GuideShow[], now);
  const ci = currentSlotIndex(now);
  const cur = lineup[ci], next = lineup[(ci + 1) % lineup.length];
  const pct = ((now.getHours() - cur.startHour) * 60 + now.getMinutes()) / (GUIDE_BLOCK_HOURS * 60) * 100;
  const day = now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  return <>
    <section className="ptv-onair" {...e.tag("playerstv.live.onair")}>
      <img className="ptv-onair-bg" src={cur.show.image} alt="" />
      <div className="ptv-onair-body">
        <div className="ptv-onair-top"><span className="ptv-onair-pill"><i />{e.t("playerstv.live.onair.label", "NOW ON AIR")}</span><small>{fmtHour(cur.startHour)} – {fmtHour(cur.endHour)}</small></div>
        <span className="ptv-onair-cat">{cur.show.category}</span>
        <h2>{cur.show.title}</h2>
        <p>{cur.show.description}</p>
        <div className="ptv-onair-bar"><span style={{ width: `${Math.min(100, pct)}%` }} /></div>
        <div className="ptv-onair-next"><span>{e.t("playerstv.live.next", "UP NEXT")}</span><strong>{next.show.title}</strong><small>{fmtHour(next.startHour)}</small></div>
      </div>
    </section>
    <section className="ptv-guide">
      <header><div><span className="ptv-eyebrow">{e.t("playerstv.live.guide.eyebrow", "TODAY'S LINEUP")}</span><h3>{day}</h3></div></header>
      <div className="ptv-guide-row">{lineup.map((s, i) => <div key={i} className={`ptv-guide-card${i === ci ? " is-now" : ""}${i < ci ? " is-past" : ""}`} style={{ animationDelay: `${i * 0.06}s` }}>
        <div className="ptv-guide-img"><img className="ptv-guide-blur" src={s.show.image} alt="" aria-hidden="true" /><img className="ptv-guide-main" src={s.show.image} alt="" loading="lazy" />{i === ci && <span className="ptv-guide-now">LIVE</span>}</div>
        <small>{fmtHour(s.startHour)}</small><strong>{s.show.title}</strong>
      </div>)}</div>
      <p className="ptv-guide-note">{e.t("playerstv.live.guide.note", "Lineup refreshes every day. Programming may vary.")}</p>
    </section>
  </>;
}

function Watch({ liveState }: Pick<Props, "liveState">) {
  const e = useEditable();
  return <div className="ptv-watch"><LiveFeed /><LiveGuide />{liveState?.isLive && <div className="ptv-copy"><FanLiveExperience state={liveState} title={e.t("playerstv.live.roomTitle", "PlayersTV Live")} /></div>}<div className="ptv-copy ptv-watch-more"><h2>{e.t("playerstv.live.title", "THE NETWORK. WHERE YOU ARE.")}</h2><p>{e.long("playerstv.live.description", PLAYERSTV_CONTENT.watchDescription)}</p><Button className="ptv-primary" asChild><a href={e.link("playerstv.live.watchLink", PLAYERSTV_CONTENT.watchUrl)} target="_blank" rel="noreferrer"><Play size={15} />{e.t("playerstv.live.watchLabel", "Watch on PlayersTV")}<ExternalLink size={14} /></a></Button></div><div className="ptv-platforms">{PLAYERSTV_CONTENT.platforms.map((s, i) => <a key={s.name} href={e.link(`playerstv.platforms.${i}.link`, s.url)} target="_blank" rel="noreferrer">{e.t(`playerstv.platforms.${i}.name`, s.name)}</a>)}</div></div>;
}

export function PlayersTvExperience(props: Props) {
  const e = useEditable();
  const { session, joined, join, signOut } = useFanAppSession();
  const [playing, setPlaying] = useState<string | null>(null);
  const memberSince = session ? fmtDate(session.joinedAt.slice(0, 10)) : "";
  // Reaching "You're In" means the fan unlocked the app: remember it so the
  // Profile screen can offer sign-out the next time they visit.
  useEffect(() => { if (props.pageKey === "youreIn") join(); }, [props.pageKey, join]);
  // Warm the 3D globe while the fan is elsewhere, so the Circle tab opens instantly.
  const staticPreview = usePreviewStatic();
  useEffect(() => { if (!staticPreview) preloadCommunityGlobe(); }, [staticPreview]);
  // Returning from Google sign-in mid-RSVP: go straight back to the Circle.
  useEffect(() => { if (!staticPreview && readPendingRsvp() && props.pageKey !== "foundation") props.onNavigate("foundation"); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (props.pageKey === "landing") return <Landing experience={props.experience} onCta={props.onCta} />;
  if (props.pageKey === "youreIn") return <Joined onCta={props.onCta} />;
  const tabs = withPlayersCircleTab(props.experience.nav.tabs).filter(t => !t.hidden);
  const icons: Record<string, typeof Home> = { home: Home, users: Users, video: Tv, news: Newspaper, user: User, live: Radio, crown: Crown };
  const key = props.pageKey;
  let screen;
  if (key === "home") screen = <HomePage onNavigate={props.onNavigate} onPlay={setPlaying} />;
  else if (key === "videos" || key === "docAndGlo") screen = <Videos onPlay={setPlaying} />;
  else if (key === "news") screen = <News />;
  else if (key === "social" || key === "bio") screen = <Social onPlay={setPlaying} onNavigate={props.onNavigate} />;
  else if (key === "live") screen = <Watch liveState={props.liveState} />;
  else if (key === "foundation") screen = <CommunityHub onNavigate={props.onNavigate} />;
  else if (key === "events") screen = <><Hero kind="events" title="EVENTS & EXPERIENCES" description="Follow the official PlayersTV channels for announced events and appearances." image={PLAYERSTV_MEDIA.about} /><div className="ptv-empty">{e.t("playerstv.events.empty", "No upcoming events have been added.")}</div><Social onPlay={setPlaying} onNavigate={props.onNavigate} /></>;
  else screen = <><div className="ptv-profile"><span><User size={28} /></span><div><h1>{e.t("playerstv.profile.title", "YOUR PLAYERS CIRCLE")}</h1><p>{e.t("playerstv.profile.subtitle", "Connected to the culture.")}</p></div></div><div className="ptv-socials">{e.show("playerstv.profile.status.show") ? <div className="ptv-member-row" {...e.tag("playerstv.profile.status")}><span>{joined ? <Check size={17} /> : <User size={17} />}</span><div><h2>{joined ? e.t("playerstv.profile.status.memberTitle", "CIRCLE MEMBER") : e.t("playerstv.profile.status.guestTitle", "NOT SIGNED IN")}</h2><p>{joined ? e.t("playerstv.profile.status.memberBody", `Member since ${memberSince}`) : e.t("playerstv.profile.status.guestBody", "Join to keep your Players Circle access.")}</p></div></div> : null}<Button variant="ghost" onClick={() => props.onNavigate("live")}>{e.t("playerstv.profile.watch", "Watch PlayersTV")}<ChevronRight size={16} /></Button><Button variant="ghost" onClick={() => props.onNavigate("social")}>{e.t("playerstv.profile.follow", "Follow the network")}<ChevronRight size={16} /></Button><a href={e.link("playerstv.profile.privacyLink", "https://playerstv.com/privacy-policy/")} target="_blank" rel="noreferrer">{e.t("playerstv.profile.privacyLabel", "Privacy policy")}<ExternalLink size={14} /></a>{joined ? <Button variant="ghost" className="ptv-signout" {...e.tag("playerstv.profile.signout")} onClick={() => { signOut(); props.onNavigate("landing"); }}><LogOut size={15} />{e.t("playerstv.profile.signout.label", "Sign out")}</Button> : <Button className="ptv-primary" {...e.tag("playerstv.profile.join")} onClick={() => props.onNavigate("landing")}><Users size={15} />{e.t("playerstv.profile.join.label", "Join the Community")}</Button>}</div></>;
  return <div className="ptv-app"><div className="ptv-scroll"><header className="ptv-header"><Button variant="ghost" className="ptv-logo" aria-label="PlayersTV home" onClick={() => props.onNavigate("home")}><Brand /></Button><div className="ptv-header-actions"><Button variant="ghost" className="ptv-icon" aria-label="PlayersTV news" onClick={() => props.onNavigate("news")}><Bell size={19} /></Button><Button variant="ghost" className="ptv-icon" aria-label="Your profile" onClick={() => props.onNavigate("profile")}><User size={19} /></Button></div></header>{screen}<footer className="ptv-footer">{e.t("playerstv.footer", "PlayersTV · Powered by PlayersOS")}</footer></div>{!props.experience.nav.hidden && <nav className="ptv-nav" aria-label="PlayersTV navigation">{tabs.map(t => { const Icon = icons[t.icon] ?? Home; return <Button variant="ghost" key={t.id} aria-current={t.pageKey === key ? "page" : undefined} onClick={() => props.onNavigate(t.pageKey)} {...e.tag(`playerstv.nav.${t.id}`)}><Icon size={20} />{props.experience.nav.showLabels && <span>{e.t(`playerstv.nav.${t.id}.label`, t.label)}</span>}</Button>; })}</nav>}{playing && <Player id={playing} onClose={() => setPlaying(null)} />}</div>;
}