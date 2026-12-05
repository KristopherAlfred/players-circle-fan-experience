import { useEffect, useState } from "react";
import {
  Bell, Camera, ChevronRight, Crown, Gift, HelpCircle, Home,
  Lock, Music2, Newspaper, Play, Radio, Settings, Share2, Ticket, User,
  Users, Video,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import type { ExperienceConfig, ExperiencePageKeyName } from "@/lib/experienceConfig";
import { FanLiveExperience, useFanLiveState } from "./FanLiveExperience";
import { useEditable } from "./EditableContent";
import content from "@/lib/dameTimeContent.json";
import "@fontsource/bebas-neue/400.css";
import "@fontsource/oswald/700.css";
import "@fontsource/inter/400.css";
import "./dametime-experience.css";
import "./playerstv-experience.css";
import "./dametime-source-format.css";

const ROOT = "/experience/dametime";
const img = (path: string) => `${ROOT}/images/${path}`;
const asset = (path: string) => path.startsWith("/") ? `${ROOT}${path}` : path;

type Props = {
  experience: ExperienceConfig;
  pageKey: ExperiencePageKeyName;
  liveState: ReturnType<typeof useFanLiveState>;
  onNavigate: (key: ExperiencePageKeyName) => void;
  onCta: () => void;
};

function Header({ onNavigate }: Pick<Props, "onNavigate">) {
  const e = useEditable();
  return <header className="dame-header" {...e.tag("dame.header")}><Button variant="ghost" className="dame-mark" onClick={() => onNavigate("home")} aria-label="Home"><img src={e.img("dame.header.logo", img("dametime-crown.png"))} alt="" /><span>{e.t("dame.header.brand", "DAMETIME")}</span></Button><div className="dame-header-actions"><Button variant="ghost" size="icon" onClick={() => onNavigate("profile")} aria-label="Notifications"><Bell size={21} /></Button><Button variant="ghost" size="icon" onClick={() => onNavigate("profile")} aria-label="Profile"><img src={e.img("dame.header.avatar", img("default-pfp.svg"))} alt="" /></Button></div></header>;
}
function Nav({ pageKey, onNavigate }: Pick<Props, "pageKey" | "onNavigate">) {
  const e = useEditable();
  const tabs = [["home", "HOME", Home], ["social", "SOCIAL", Users], ["videos", "VIDEOS", Video], ["news", "NEWS", Newspaper], ["profile", "PROFILE", User]] as const;
  const active = pageKey === "events" || pageKey === "docAndGlo" ? "home" : pageKey === "live" ? "social" : pageKey;
  return <nav className="dame-nav" aria-label="Fan app navigation" {...e.tag("dame.tabBar")}>{tabs.map(([key,label,Icon]) => <Button variant="ghost" key={key} className={active === key ? "active" : ""} aria-current={active === key ? "page" : undefined} onClick={() => onNavigate(key)}><Icon size={21}/><span>{e.t(`dame.tabBar.${key}`, label)}</span><i /></Button>)}</nav>;
}
function MemberShell({ children, pageKey, onNavigate }: Pick<Props, "pageKey" | "onNavigate"> & { children: React.ReactNode }) {
  return <div className={`dame-app dame-page-${pageKey}`}><div className="dame-scroll"><Header onNavigate={onNavigate}/>{children}</div><Nav pageKey={pageKey} onNavigate={onNavigate}/></div>;
}

function Landing({ onCta }: Pick<Props, "experience" | "onCta">) {
  const e = useEditable();
  const perks = [
    { id: "follow", Icon: Users, title: "FOLLOW", sub: "Dame on and off the court" },
    { id: "exclusive", Icon: Play, title: "EXCLUSIVE", sub: "Drops & behind the scenes" },
    { id: "music", Icon: Music2, title: "MUSIC", sub: "Dame D.O.L.L.A. releases" },
    { id: "updated", Icon: Bell, title: "STAY UPDATED", sub: "News, games & events" },
  ];
  const links = [
    { id: "music", label: "Dame D.O.L.L.A.", sub: "Listen on Spotify", url: "https://open.spotify.com/artist/2LzWBpcPmw5lmbHJ1FtLgr", Icon: Music2, shot: "/experience/dametime/images/dameheadphones.png" },
    { id: "wikipedia", label: "Dame's Story", sub: "Career, records & life", url: "https://en.wikipedia.org/wiki/Damian_Lillard", Icon: Crown },
    { id: "espn", label: "Live Stats", sub: "Season stats on ESPN", url: "https://www.espn.com/nba/player/_/id/6606/damian-lillard", Icon: Users },
    { id: "highlights", label: "Highlights", sub: "Dame Time on YouTube", url: "https://www.youtube.com/results?search_query=damian+lillard+highlights", Icon: Play, shot: "/experience/dametime/images/dame-court.jpg" },
    { id: "shoes", label: "Dame Signature Shoe", sub: "Shop on adidas", url: "https://www.adidas.com/us/dame", Icon: Gift, shot: "/experience/dametime/images/dame10-shoe.jpg" },
    { id: "instagram", label: "Instagram", sub: "@damianlillard", url: "https://www.instagram.com/damianlillard/", Icon: Camera, shot: "/experience/dametime/images/dame-portrait.jpg" },
  ];
  return <div className="ptv-app ptv-land dame-ptv-land"><div className="ptv-scroll">
    <section className="ptv-land-hero"><video className="ptv-land-img" src={e.link("dame.landing.ptv.video", `${ROOT}/videos/landing-hero.mp4`)} poster={e.img("dame.landing.ptv.image", img("dame-portrait.jpg"))} autoPlay muted loop playsInline aria-label="Damian Lillard highlights" /><div className="ptv-land-sweep" /><div className="ptv-land-shade" /></section>
    <section className="ptv-land-copy" {...e.tag("dame.landing.ptv.copy")}>
      <div className="dame-land-name" {...e.tag("dame.landing.ptv.name")}><h1>{e.t("dame.landing.ptv.name.text", "DAMIAN LILLARD")}</h1><svg className="dame-land-verified" viewBox="0 0 24 24" role="img" aria-label="Verified account"><path d="M12 2.35A2.985 2.985 0 0 1 16.825 3.643A2.985 2.985 0 0 1 20.357 7.175A2.985 2.985 0 0 1 21.65 12A2.985 2.985 0 0 1 20.357 16.825A2.985 2.985 0 0 1 16.825 20.357A2.985 2.985 0 0 1 12 21.65A2.985 2.985 0 0 1 7.175 20.357A2.985 2.985 0 0 1 3.643 16.825A2.985 2.985 0 0 1 2.35 12A2.985 2.985 0 0 1 3.643 7.175A2.985 2.985 0 0 1 7.175 3.643A2.985 2.985 0 0 1 12 2.35Z" fill="#1d9bf0" /><path d="M7.9 12.3l2.9 2.9 5.4-6.1" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg></div>
      <p className="ptv-land-tag">{e.t("dame.landing.ptv.eyebrow", "THE OFFICIAL DAMIAN LILLARD FAN APP")}</p>

      <Button className="ptv-land-cta" onClick={onCta}>{e.t("dame.landing.ptv.button", "JOIN MY CIRCLE")}<ChevronRight size={16} /></Button>
      <small className="ptv-land-note">{e.t("dame.landing.ptv.note", "Free to join. By joining you agree to receive occasional updates.")}</small>
      <div className="ptv-land-perks">{perks.map((p, i) => <div key={p.id} style={{ animationDelay: `${0.9 + i * 0.12}s` }} {...e.tag(`dame.landing.ptv.perk.${p.id}`)}><p.Icon size={20} /><strong>{e.t(`dame.landing.ptv.perk.${p.id}.title`, p.title)}</strong><span>{e.t(`dame.landing.ptv.perk.${p.id}.sub`, p.sub)}</span></div>)}</div>
      <div className="ptv-land-links">{links.map(l => { const p = `dame.landing.ptv.link.${l.id}`; const url = e.link(`${p}.url`, l.url); let host = ""; try { host = new URL(url).hostname.replace(/^www\./, ""); } catch { host = ""; } return e.show(`${p}.show`) ? <a key={l.id} href={url} target="_blank" rel="noreferrer" {...e.tag(p)}><div className="ptv-live-shot"><img src={e.img(`${p}.image`, (l as { shot?: string }).shot ?? `https://api.microlink.io/?url=${encodeURIComponent(url)}&screenshot=true&meta=false&embed=screenshot.url`)} alt="" loading="lazy" />{host && <span className="ptv-live-host"><img src={`https://www.google.com/s2/favicons?domain=${host}&sz=64`} alt="" />{host}</span>}</div><div className="ptv-live-meta"><span className="ptv-land-link-ic"><l.Icon size={16} /></span><div><strong>{e.t(`${p}.label`, l.label)}</strong><small>{e.t(`${p}.sub`, l.sub)}</small></div><ChevronRight size={14} /></div></a> : null; })}</div>
      <p className="ptv-land-foot">{e.t("dame.landing.ptv.footer", "DAME TIME. EVERY TIME.")}</p><i className="ptv-land-line" />
    </section>
  </div></div>;
}

function Joined({ experience, onCta }: Pick<Props, "experience" | "onCta">) {
  const e = useEditable();
  const page = experience.pages.youreIn;
  const bits = Array.from({ length: 28 }, (_, i) => i);
  return <div className="dame-joined dame-joined-fx"><img className="dame-joined-bg" src={e.img("dame.joined.photo", img("dame-portrait.jpg"))} alt="" /><div className="dame-joined-shade" />
    <div className="dame-confetti" aria-hidden="true">{bits.map(i => <span key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 7) * 0.12}s`, animationDuration: `${2.2 + (i % 5) * 0.35}s` }} className={i % 3 ? "" : "alt"} />)}</div>
    <div className="dame-joined-copy" {...e.tag("dame.joined")}>
      <div className="dame-joined-badge"><span className="dame-ring" /><span className="dame-ring r2" /><span className="dame-check">✓</span></div>
      <p>{e.t("dame.joined.eyebrow", page.subhead || "WELCOME TO THE CIRCLE")}</p>
      <h1>{e.t("dame.joined.headline", page.headline || "YOU'RE IN.")}</h1>
      <span>{e.long("dame.joined.body", page.body || "")}</span>
      <Button className="dame-primary dame-joined-cta" onClick={onCta}>{e.t("dame.joined.button", page.ctaLabel || "Enter DameTime")}<span>→</span></Button>
    </div></div>;
}

function HomePage({ onNavigate, liveState }: Pick<Props, "onNavigate" | "liveState">) {
  const e = useEditable();
  const [slide, setSlide] = useState(0);
  const isLive = Boolean(liveState?.isLive);
  const base = [
    { n: 1, cta: isLive ? "Join Live Now" : "Tap to Join Live", key: "live", title: isLive ? "DAME LIVE NOW" : "WATCH DAME LIVE", sub: isLive ? "JOIN THE ROOM" : "NEXT LIVE • MEMBERS FIRST", image: img("damecity.png"), icon: Radio },
    { n: 2, cta: "Enter Giveaways", key: "events", title: "NEW GIVEAWAY SOON", sub: "SIGN UP NOW", image: img("giftbox.png"), icon: Gift },
    { n: 3, cta: "Listen Now", key: "docAndGlo", title: "DAME D.O.L.L.A", sub: "JUST DROPPED HERE IN APP", image: img("dollaboombox.png"), icon: Music2 },
    { n: 4, cta: "Watch Now", key: "videos", title: "NEW VIDEO OUT NOW!", sub: "EXCLUSIVE CONTENT", image: img("dameexclusive-carousel.png"), icon: Play },
  ];
  const sfx = (s: { key: string }) => (s.key === "live" && isLive ? "Live" : "");
  const slides = e.order("dame.home.slides", base, (s) => `dame.home.slide${s.n}`).map((s) => {
    const p = `dame.home.slide${s.n}`;
    return { ...s, p, visible: e.show(`${p}.show`), title: e.t(`${p}.title${sfx(s)}`, s.title), sub: e.t(`${p}.subtitle${sfx(s)}`, s.sub), cta: e.t(`${p}.button${sfx(s)}`, s.cta), image: e.img(`${p}.image`, s.image) };
  }).filter((s) => s.visible);
  const count = Math.max(slides.length, 1);
  useEffect(() => { if (isLive) { setSlide(0); return; } const timer = window.setInterval(() => setSlide((v) => (v + 1) % count), 3000); return () => window.clearInterval(timer); }, [isLive, count]);
  const cards = [
    { n: 1, title: "EXCLUSIVE\nVIDEOS", image: "dameexclusive.png", page: "videos", icon: Play },
    { n: 2, title: "LATEST NEWS\n& UPDATES", image: "dametimenewshome.png", page: "news" },
    { n: 3, title: "EVENTS &\nGIVEAWAYS", image: "eventsbackground.png", page: "events", icon: Lock },
    { n: 4, title: "DAME\nD.O.L.L.A\nMUSIC", image: "damedollamusichome.png", page: "docAndGlo", icon: Music2 },
  ];
  return <MemberShell pageKey="home" onNavigate={onNavigate}><h1 className="dame-welcome" {...e.tag("dame.home.welcome")}>{e.t("dame.home.welcome.line1", "Welcome back,")}<span>{e.t("dame.home.welcome.line2", "Dame")} <em>{e.t("dame.home.welcome.highlight", "Nation!")}</em></span></h1><section className="dame-carousel"><div className="dame-track" style={{ transform: `translateX(-${(slide % count) * 100}%)` }}>{slides.map((item) => <button key={item.key} type="button" {...e.tag(item.p, "dame.home.slides")} onClick={() => onNavigate(item.key)}><div><h1>{item.title}</h1><p>{item.sub}</p><span>{item.cta} <item.icon size={18} /></span></div><img src={item.image} alt="" /></button>)}</div><div className="dame-dots">{slides.map((_, i) => <span key={i} className={slide % count === i ? "active" : ""} />)}</div></section>
    <section className="dame-home-grid">{e.order("dame.home.cards", cards, (c) => `dame.home.card${c.n}`).map((c) => e.show(`dame.home.card${c.n}.show`) ? <HomeCard key={c.n} tag={e.tag(`dame.home.card${c.n}`, "dame.home.cards")} title={e.long(`dame.home.card${c.n}.title`, c.title)} image={e.img(`dame.home.card${c.n}.image`, img(c.image))} onClick={() => onNavigate(c.page)} icon={c.icon} /> : null)}</section>
  </MemberShell>;
}

function HomeCard({ title, image, onClick, icon: Icon, wide, tag }: { title: string; image: string; onClick: () => void; icon?: typeof Play; wide?: boolean; tag?: Record<string, unknown> }) {
  return <button type="button" className={wide ? "wide" : ""} onClick={onClick} {...tag}><h2>{title}</h2><img src={image} alt="" />{Icon ? <Icon className="dame-card-icon" size={19} /> : null}</button>;
}

const HERO_COPY: Record<string, { lines: string[]; tag?: string; sub: string }> = {
  social: { lines: ["Stay", "Connected", "Stay", "Locked In"], sub: "Follow every post, video, stream, and update across Dame’s world." },
  videos: { lines: ["Dame", "Time"], tag: "The Official Video Hub", sub: "Exclusive Content. Real Access." },
  news: { lines: ["Latest News", "& Updates"], sub: "Stay up to date with everything Dame. News, newsletters, and exclusive updates." },
  music: { lines: ["Dame", "D.O.L.L.A"], tag: "The Official Music Hub", sub: "Exclusive Music. Built For The Culture." },
  events: { lines: ["Dame", "Events"], tag: "Exclusive Access. Unforgettable Experiences.", sub: "Be part of exclusive events, pop-ups, appearances, and once-in-a-lifetime experiences with Dame." },
  profile: { lines: ["My Profile"], sub: "Manage your account, track your activity, and unlock more with DameTime." },
};

function Hero({ kind, image, liveTitle, liveTag }: { kind: string; image: string; liveTitle?: string; liveTag?: string }) {
  const e = useEditable();
  const c = kind === "live" ? { lines: [liveTitle ?? ""], tag: liveTag, sub: "" } : HERO_COPY[kind];
  const lines = e.long(`dame.${kind}.hero.title`, c.lines.join("\n")).split("\n").filter(Boolean);
  const tag = e.t(`dame.${kind}.hero.tagline`, c.tag ?? "");
  const sub = e.long(`dame.${kind}.hero.description`, c.sub);
  return <section className={`dame-section-hero dame-source-hero-${kind}`} {...e.tag(`dame.${kind}.hero`)}><img src={e.img(`dame.${kind}.hero.image`, img(image))} alt=""/><div><h1>{lines.map((line,i)=><span key={`${line}-${i}`} className={i%2 ? "script" : ""}>{line}</span>)}</h1>{tag ? <h3>{tag}</h3> : null}{sub ? <p>{sub}</p> : null}</div></section>;
}

function SocialPage({ onNavigate }: Pick<Props, "onNavigate">) {
  const e = useEditable();
  const [filter,setFilter]=useState("INSTAGRAM");
  const source = filter === "X" ? "x" : filter === "FACEBOOK" ? "facebook" : "threads";
  const posts = filter === "X" ? content.x : filter === "FACEBOOK" ? content.facebook : content.threads;
  return <MemberShell pageKey="social" onNavigate={onNavigate}><Hero kind="social" image="damesocial-hero-cutout.png"/><Filters values={["INSTAGRAM","X","FACEBOOK","THREADS","LIVE"]} value={filter} onChange={v=>v === "LIVE" ? onNavigate("live") : setFilter(v)}/>{filter === "INSTAGRAM" ? <div className="dame-social-grid">{e.order("dame.social.instagram", content.instagram.map((post, i) => ({ post, i })), ({ i }) => `dame.social.instagram${i+1}`).map(({ post, i })=> e.show(`dame.social.instagram${i+1}.show`) ? <a key={post.id} {...e.tag(`dame.social.instagram${i+1}`, "dame.social.instagram")} href={e.link(`dame.social.instagram${i+1}.link`, post.permalink)} target="_blank" rel="noreferrer"><img src={e.img(`dame.social.instagram${i+1}.image`, asset(post.image))} alt="Social post"/></a> : null)}</div> : <div className="dame-social-feed">{e.order(`dame.social.${source}`, (posts as typeof content.threads).map((post, i) => ({ post, i })), ({ i }) => `dame.social.${source}${i+1}`).map(({ post, i })=>{ const p = `dame.social.${source}${i+1}`; if (!e.show(`${p}.show`)) return null; const media = post.media[0] ? e.img(`${p}.image`, asset(post.media[0].image)) : e.img(`${p}.image`, ""); return <a {...e.tag(p, `dame.social.${source}`)} href={e.link(`${p}.link`, post.permalink)} key={post.id} target="_blank" rel="noreferrer"><header><img src={e.img(`${p}.avatar`, asset(post.author.avatar))} alt=""/><div><strong>{e.t(`${p}.authorName`, post.author.name)}</strong><small>{e.t(`${p}.authorHandle`, post.author.handle)}</small></div></header><p>{e.long(`${p}.text`, post.text)}</p>{media ? <img src={media} alt=""/> : null}</a>; })}</div>}</MemberShell>;
}
function VideosPage({ onNavigate }: Pick<Props, "onNavigate">) {
  const e = useEditable();
  const [filter,setFilter]=useState("YOUTUBE");
  return <MemberShell pageKey="videos" onNavigate={onNavigate}><Hero kind="videos" image="damevideos-hero-cutout.png"/><Filters values={["YOUTUBE","EXCLUSIVE","PAST LIVES"]} value={filter} onChange={setFilter}/><div className="dame-list">{filter === "YOUTUBE" ? e.order("dame.videos.list", content.youtube.map((video, i) => ({ video, i })), ({ i }) => `dame.videos.video${i+1}`).map(({ video, i })=>{ const p = `dame.videos.video${i+1}`; if (!e.show(`${p}.show`)) return null; return <a className="dame-content-row" {...e.tag(p, "dame.videos.list")} href={e.link(`${p}.link`, video.permalink)} target="_blank" rel="noreferrer" key={video.id}><div className="dame-thumb"><img src={e.img(`${p}.thumbnail`, asset(video.thumbnail))} alt=""/><Play size={14} fill="currentColor"/><small>{e.t(`${p}.duration`, video.duration)}</small></div><div><h2>{e.t(`${p}.title`, video.title)}</h2><p>{e.t(`${p}.details`, [video.viewsLabel,video.publishedLabel].filter(Boolean).join(" · "))}</p></div></a>; }) : <div className="dame-empty">{filter === "EXCLUSIVE" ? e.t("dame.videos.empty.exclusive", "No exclusive videos yet!") : e.t("dame.videos.empty.pastLives", "No past lives yet!")}</div>}</div></MemberShell>;
}
function NewsPage({ onNavigate }: Pick<Props, "onNavigate">) {
 const e = useEditable();
 const [filter,setFilter]=useState("ALL");
 const items=content.news.map((item, i) => ({ item, i })).filter(({ item })=>filter === "ALL" || (filter === "NEWSLETTERS" ? item.category === "newsletters" || item.category === "news" : item.category === "insights"));
 const rows = e.order("dame.news.list", items, ({ i }) => `dame.news.story${i+1}`).map(({ item, i }) => { const p = `dame.news.story${i+1}`; if (!e.show(`${p}.show`)) return null; return <a className="dame-content-row" {...e.tag(p, "dame.news.list")} href={e.link(`${p}.link`, item.href)} target="_blank" rel="noreferrer" key={item.id}><div className="dame-thumb"><img src={e.img(`${p}.thumbnail`, asset(item.thumbnail))} alt=""/><Newspaper size={14}/><small>{e.t(`${p}.date`, item.date)}</small></div><div><h2>{e.t(`${p}.title`, item.title)}</h2><p>{e.long(`${p}.description`, item.description)}</p></div></a>; });
 return <MemberShell pageKey="news" onNavigate={onNavigate}><Hero kind="news" image="damenews-hero-cutout.png"/><Filters values={["ALL","NEWSLETTERS","INSIGHTS"]} value={filter} onChange={setFilter}/><div className="dame-list">{items.length ? rows : <div className="dame-empty">{e.t("dame.news.empty", "No exclusives yet!")}</div>}</div></MemberShell>;
}
function MusicPage({ onNavigate }: Pick<Props,"onNavigate">) {
 const e = useEditable();
 const sections = [["albums", "Albums", content.music.albums], ["singles", "Singles & EPs", content.music.singles]] as const;
 return <MemberShell pageKey="docAndGlo" onNavigate={onNavigate}><Hero kind="music" image="damemusic-hero-cutout.png"/><h3 className="dame-section-title" {...e.tag("dame.music.songs")}>{e.t("dame.music.songs.heading", "Songs")}</h3><div className="dame-song-list">{e.order("dame.music.songs", content.music.topTracks.slice(0,5).map((track, i) => ({ track, i })), ({ i }) => `dame.music.song${i+1}`).map(({ track, i }, pos)=>{ const p = `dame.music.song${i+1}`; if (!e.show(`${p}.show`)) return null; return <a key={track.id} {...e.tag(p, "dame.music.songs")} href={e.link(`${p}.link`, track.spotifyUrl)} target="_blank" rel="noreferrer"><span>{pos+1}</span><div><h2>{e.t(`${p}.title`, track.title)}</h2><p>{e.t(`${p}.artist`, track.artist)}</p></div><small>{e.t(`${p}.duration`, track.duration)}</small><Play size={14}/></a>; })}</div>{sections.map(([id,title,releases])=><section key={id}><h3 className="dame-section-title">{e.t(`dame.music.${id}.heading`, title)}</h3><div className="dame-albums">{e.order(`dame.music.${id}`, (releases as typeof content.music.albums).map((release, i) => ({ release, i })), ({ i }) => `dame.music.${id}${i+1}`).map(({ release, i })=>{ const p = `dame.music.${id}${i+1}`; if (!e.show(`${p}.show`)) return null; const name = e.t(`${p}.title`, release.title); return <a key={release.id} {...e.tag(p, `dame.music.${id}`)} href={e.link(`${p}.link`, release.spotifyUrl)} target="_blank" rel="noreferrer"><img src={e.img(`${p}.cover`, asset(release.coverImage))} alt={name}/><h2>{name}</h2><p>{e.t(`${p}.year`, String(release.year))}</p></a>; })}</div></section>)}</MemberShell>;
}
function EventsPage({ onNavigate }: Pick<Props,"onNavigate">) {
 const e = useEditable();
 const [filter,setFilter]=useState("UPCOMING");
 const upcoming = e.t("dame.events.empty.upcoming", "No events now, check back soon!");
 const giveaways = e.t("dame.events.empty.giveaways", "DAME Giveaways soon!");
 return <MemberShell pageKey="events" onNavigate={onNavigate}><Hero kind="events" image="dameevents-hero-cutout.png"/><Filters values={["UPCOMING","GIVEAWAYS"]} value={filter} onChange={setFilter}/><div className="dame-event-grid">{Array.from({length:6},(_,i)=><div key={i}>{filter === "UPCOMING" ? upcoming : giveaways}</div>)}</div></MemberShell>;
}

function ProfilePage({ onNavigate }: Pick<Props, "onNavigate">) {
  const e = useEditable();
  const rows = [[Settings,"Account Settings"],[Bell,"Notifications"],[Share2,"Privacy"],[HelpCircle,"Help & Support"]] as const;
  const stats = [{ Icon: Crown, value: "0", label: "POINTS" }, { Icon: Users, value: "0", label: "LIVES JOINED" }, { Icon: Ticket, value: "0", label: "GIVEAWAYS" }, { Icon: Play, value: "0", label: "WATCHED" }];
  return <MemberShell pageKey="profile" onNavigate={onNavigate}><Hero kind="profile" image="dameprofile-hero.png" /><section className="dame-profile-card" {...e.tag("dame.profile.member")}><div className="dame-profile-row"><span className="dame-avatar"><img src={e.img("dame.profile.member.avatar", img("default-pfp.svg"))} alt="Fan" /><Camera size={11} /></span><div><h2>{e.t("dame.profile.member.name", "DameTime Fan")}</h2><p>{e.t("dame.profile.member.handle", "@dametimefan")}</p></div><button type="button">{e.t("dame.profile.member.editButton", "EDIT")}</button></div><span className="dame-member-pill"><Crown size={14} /> {e.t("dame.profile.member.badge", "DAMETIME MEMBER")}</span></section><section className="dame-stats">{e.order("dame.profile.stats", stats.map((s, i) => ({ ...s, i })), ({ i }) => `dame.profile.stat${i+1}`).map(({ Icon, value, label, i }) => e.show(`dame.profile.stat${i+1}.show`) ? <div key={label} {...e.tag(`dame.profile.stat${i+1}`, "dame.profile.stats")}><Icon size={17}/><strong>{e.t(`dame.profile.stat${i+1}.value`, value)}</strong><span>{e.t(`dame.profile.stat${i+1}.label`, label)}</span></div> : null)}</section><section className="dame-settings">{e.order("dame.profile.settings", rows.map(([Icon, label], i) => ({ Icon, label, i })), ({ i }) => `dame.profile.setting${i+1}`).map(({ Icon, label, i }) => e.show(`dame.profile.setting${i+1}.show`) ? <button type="button" key={label} {...e.tag(`dame.profile.setting${i+1}`, "dame.profile.settings")}><Icon size={19}/><span><strong>{e.t(`dame.profile.setting${i+1}.title`, label)}</strong><small>{e.t(`dame.profile.setting${i+1}.description`, `Manage your ${label.toLowerCase()}`)}</small></span><ChevronRight size={17}/></button> : null)}</section></MemberShell>;
}

function LivePage({ onNavigate, liveState, experience }: Pick<Props, "onNavigate" | "liveState" | "experience">) {
  const e = useEditable();
  const title = liveState?.isLive ? e.t("dame.live.hero.titleLive", "LIVE NOW") : e.t("dame.live.hero.titleOffline", "WATCH LIVE");
  return <MemberShell pageKey="live" onNavigate={onNavigate}><Hero kind="live" image="dametimewatchmelive.png" liveTag={e.t("dame.live.hero.eyebrow", "DAME TIME")} liveTitle={title} /><div className="dame-live-room"><FanLiveExperience state={liveState} title={e.t("dame.live.room.title", experience.pages.live.headline || "Dame Live")} /></div></MemberShell>;
}

function Filters({ values, value, onChange }: { values: string[]; value: string; onChange: (value: string) => void }) {
  return <div className="dame-filters" role="tablist">{values.map((item) => <Button variant="ghost" role="tab" aria-selected={item === value} key={item} className={item === value ? "active" : ""} onClick={() => onChange(item)}>{item}</Button>)}</div>;
}

export function DameTimeExperience(props: Props) {
  if (props.pageKey === "landing") return <Landing experience={props.experience} onCta={props.onCta} />;
  if (props.pageKey === "youreIn") return <Joined experience={props.experience} onCta={props.onCta} />;
  if (props.pageKey === "home") return <HomePage onNavigate={props.onNavigate} liveState={props.liveState} />;
  if (props.pageKey === "social") return <SocialPage onNavigate={props.onNavigate} />;
  if (props.pageKey === "videos") return <VideosPage onNavigate={props.onNavigate} />;
  if (props.pageKey === "news") return <NewsPage onNavigate={props.onNavigate} />;
  if (props.pageKey === "docAndGlo") return <MusicPage onNavigate={props.onNavigate} />;
  if (props.pageKey === "events") return <EventsPage onNavigate={props.onNavigate} />;
  if (props.pageKey === "live") return <LivePage onNavigate={props.onNavigate} liveState={props.liveState} experience={props.experience} />;
  return <ProfilePage onNavigate={props.onNavigate} />;
}
