import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronRight, ExternalLink, Gift, Instagram, Play, Radio, Sparkles, Youtube, Heart, HandHeart, GraduationCap, Users, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ExperiencePageKeyName } from "@/lib/experienceConfig";
import type { LivePublicState } from "@/lib/liveApi";
import { fetchVideoFeed, resolveVideoAssetUrl, type ExclusiveVideoItem } from "@/lib/videosApi";
import { fetchNewsFeed, resolveNewsAssetUrl, type NewsItem } from "@/lib/newsApi";
import { SloaneFanPage } from "./SloaneFanExperience";
import { useEditable } from "./EditableContent";
import landingVideo from "@/assets/sloane-bio/landing.mp4.asset.json";
import landingPoster from "@/assets/sloane-bio/sloane-landing-focus.png.asset.json";
import welcome from "@/assets/sloane-bio/welcome-glo-circle.png.asset.json";
import docSlide from "@/assets/sloane-bio/sloanedocglo-slide.png.asset.json";
import liveSlide from "@/assets/sloane-bio/sloanelive-slide.png.asset.json";
import videoSlide from "@/assets/sloane-bio/sloanevideos-dashboard.png.asset.json";
import giftSlide from "@/assets/sloane-bio/sloanegiftbox.png.asset.json";
import newsSlide from "@/assets/sloane-bio/sloanenews-mic.png.asset.json";
import foundationSlide from "@/assets/sloane-bio/sloanestephens-foundation.png.asset.json";
import docTile from "@/assets/sloane-bio/sloanedocglo-blue.png.asset.json";
import siteTile from "@/assets/sloane-bio/website-explore.png.asset.json";
import foundationTile from "@/assets/sloane-bio/foundation-explore.png.asset.json";
import forbesTile from "@/assets/sloane-bio/explore-forbes-research.png.asset.json";
import yahooTile from "@/assets/sloane-bio/explore-yahoo-career.png.asset.json";
import fanFaces from "@/assets/fan-faces-grid.jpg";
import videoPortrait from "@/assets/sloane-bio/sloanevideos.png.asset.json";
import socialPortrait from "@/assets/sloane-bio/sloanosocial-hero.png.asset.json";
import newsPortrait from "@/assets/sloane-bio/sloanenews-hero.png.asset.json";
import foundationPortrait from "@/assets/sloane-bio/sloanefoundation-movement-hero.png.asset.json";
import socialOne from "@/assets/sloane-bio/social-Dbdvxibgucs.jpg.asset.json";
import socialTwo from "@/assets/sloane-bio/social-DbY1SjphOwm.jpg.asset.json";
import socialThree from "@/assets/sloane-bio/social-DbTb51tggaI.jpg.asset.json";
import socialFour from "@/assets/sloane-bio/social-DbO3Zf3ASDO.jpg.asset.json";
import socialFive from "@/assets/sloane-bio/social-DbOd_sVIUWr.jpg.asset.json";
import socialSix from "@/assets/sloane-bio/social-DbB0jkDEjzz.jpg.asset.json";
import socialSeven from "@/assets/sloane-bio/social-Da0cupwA0UB.jpg.asset.json";
import socialEight from "@/assets/sloane-bio/social-Da30pSEDzSb.jpg.asset.json";
import socialNine from "@/assets/sloane-bio/social-DaycoP1AVb7.jpg.asset.json";
import videoOne from "@/assets/sloane-bio/video-jX_QbzaryHA.jpg.asset.json";
import videoTwo from "@/assets/sloane-bio/video-lLJVrIyl-vg.jpg.asset.json";
import videoThree from "@/assets/sloane-bio/video-USNhIbIMatw.jpg.asset.json";
import videoFour from "@/assets/sloane-bio/video-gWhqtvzcKXM.jpg.asset.json";

const videoExamples = [
  { id: "jX_QbzaryHA", title: "Birthday bag secured", thumbnail: videoOne.url, videoUrl: "https://www.youtube.com/watch?v=jX_QbzaryHA", meta: "YOUTUBE" },
  { id: "lLJVrIyl-vg", title: "SS Travel Vlog: Tournaments, Wins & Tornadoes", thumbnail: videoTwo.url, videoUrl: "https://www.youtube.com/watch?v=lLJVrIyl-vg", meta: "12:25 · YOUTUBE" },
  { id: "USNhIbIMatw", title: "SS Travel Vlog: Road Trippin’ & Tournament Training", thumbnail: videoThree.url, videoUrl: "https://www.youtube.com/watch?v=USNhIbIMatw", meta: "9:57 · YOUTUBE" },
  { id: "gWhqtvzcKXM", title: "Life lately. 🎾", thumbnail: videoFour.url, videoUrl: "https://www.youtube.com/watch?v=gWhqtvzcKXM", meta: "0:10 · YOUTUBE" },
];
const socialPhotos = [socialOne, socialTwo, socialThree, socialFour, socialFive, socialSix, socialSeven, socialEight, socialNine];
const socialLinks = [
  { label: "Instagram", url: "https://www.instagram.com/sloanestephens/" },
  { label: "TikTok", url: "https://www.tiktok.com/@sloanestephens" },
  { label: "X", url: "https://x.com/SloaneStephens" },
  { label: "Facebook", url: "https://www.facebook.com/SloaneStephens/" },
  { label: "Threads", url: "https://www.threads.net/@sloanestephens" },
];
const newsExamples = [
  { id: "hi", title: "Hi guys!", description: "Update: we're moving up!", thumbnail: socialOne.url, category: "news" },
  { id: "back", title: "We're back, baby. 🎾", description: "Tour starts now. The YouTube is live, I'm ranked No. 305 for now, and a new chapter begins.", thumbnail: newsPortrait.url, category: "news" },
  { id: "lydia", title: "Sincerely, Sloane Episode #21 | Lydia Jacoby ✨", description: "Navigating success at a young age and pursuing a passion for fashion", thumbnail: newsSlide.url, category: "newsletters" },
  { id: "cari", title: "Sincerely, Sloane Episode #20 | Cari Champion ✨", description: "Navigating online negativity and the importance of allies", thumbnail: newsSlide.url, category: "newsletters" },
];

function GloHeader({ prefix, image, title, accent, subtitle }: { prefix: string; image: string; title: string; accent: string; subtitle: string }) {
  const e = useEditable();
  return <header className="sloane-glo-page-header" {...e.tag(`${prefix}.header`)}><span className="sloane-glo-page-brand">♧<small>{e.t("glo.header.brand", "SLOANE GLO")}</small></span><img className="sloane-glo-page-portrait" src={e.img(`${prefix}.header.photo`, image)} alt="Sloane Stephens"/><div className="sloane-glo-page-heading"><h1>{e.t(`${prefix}.header.title`, title)}<em>{e.t(`${prefix}.header.accent`, accent)}</em></h1><p>{e.long(`${prefix}.header.description`, subtitle)}</p></div></header>;
}

type Props = {
  pageKey: ExperiencePageKeyName | "newsGate";
  liveState: LivePublicState | null;
  onNavigate: (key: ExperiencePageKeyName) => void;
  onCta: () => void;
};

const baseSlides = [
  { id: "doc", eyebrow: "THE GLO EDIT", title: "Meet Doc & Glo", detail: "Body care made to move with you.", image: docSlide.url, target: "docAndGlo" as const, action: "SHOP THE DROP" },
  { id: "live", eyebrow: "CIRCLE EXCLUSIVE", title: "Live with Sloane", detail: "Come closer to the conversation.", image: liveSlide.url, target: "live" as const, action: "JOIN THE ROOM" },
  { id: "video", eyebrow: "JUST DROPPED", title: "Inside the moment", detail: "New videos from on and off the court.", image: videoSlide.url, target: "videos" as const, action: "WATCH NOW" },
  { id: "gift", eyebrow: "FOR THE CIRCLE", title: "Your next surprise", detail: "Giveaways and access for the community.", image: giftSlide.url, target: "events" as const, action: "EXPLORE MORE" },
];

const homeTiles = [
  { title: "Exclusive Videos", image: videoSlide.url, page: "videos" as const },
  { title: "Latest News & Events", image: newsSlide.url, page: "news" as const },
  { title: "The Foundation", image: foundationSlide.url, page: "foundation" as const },
  { title: "Doc & Glo", image: docTile.url, page: "docAndGlo" as const },
];

const exploreLinks = [
  { image: siteTile.url, title: "Sloane Stephens", sub: "Official website", href: "https://sloanestephens.com/" },
  { image: docTile.url, title: "Doc & Glo", sub: "Shop body care", href: "https://docandglo.com/" },
  { image: forbesTile.url, title: "Forbes", sub: "The stories behind the game", href: "https://www.forbes.com/sites/michaellore/2022/09/01/sloane-stephens-calls-for-more-female-focused-performance-research/" },
  { image: yahooTile.url, title: "Yahoo Sports", sub: "More from Sloane", href: "https://sports.yahoo.com/" },
  { image: foundationTile.url, title: "The Foundation", sub: "Changing lives through tennis", href: "https://sloanestephensfoundation.org/" },
];

const foundationCards = [
  { icon: Heart, title: "Donate", text: "Fuel tennis, tutoring, and mentorship for youth who need it most.", cta: "GIVE NOW", url: "https://www.sloanestephensfoundation.org/donate" },
  { icon: HandHeart, title: "Volunteer", text: "Show up as a mentor, coach, or community partner and change a life.", cta: "GET INVOLVED", url: "https://www.sloanestephensfoundation.org/" },
  { icon: GraduationCap, title: "Scholarships", text: "Explore the Doc & Glo Scholarship and pathways to higher education.", cta: "APPLY / LEARN", url: "https://www.sloanestephensfoundation.org/docglo" },
  { icon: Users, title: "Community", text: "Follow the movement and stay close to programs, camps, and wins.", cta: "JOIN IN", url: "https://www.instagram.com/sloanestephensfoundation/" },
];
const foundationFocus = [
  { icon: Heart, title: "Community first", text: "Programs that keep youth on the court, in the classroom, and supported at home." },
  { icon: Users, title: "Mentorship", text: "Real guidance from people who show up — building confidence beyond match point." },
  { icon: BookOpen, title: "Access & opportunity", text: "Education, tennis, and leadership pathways that open doors for the next generation." },
];
const foundationStats = [["25K+", "STUDENTS SERVED"], ["54K+", "HOURS OF SUPPORT"], ["24", "SCHOOLS REACHED"]];

export function SloaneGloExperience({ pageKey, liveState, onNavigate, onCta }: Props) {
  const e = useEditable();
  const [activeSlide, setActiveSlide] = useState(0);
  const [transitioning, setTransitioning] = useState(false);
  const [socialFilter, setSocialFilter] = useState("Instagram");
  const [videoFilter, setVideoFilter] = useState("YouTube");
  const [newsFilter, setNewsFilter] = useState("All");
  const [videos, setVideos] = useState<ExclusiveVideoItem[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const railRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useRef(false);

  const isLive = Boolean(liveState?.isLive);
  const slides = pageKey === "home" ? e.order("glo.home.slides", baseSlides.map((s, i) => {
    const p = `glo.home.slide${i + 1}`;
    const live = s.id === "live" && isLive;
    return { ...s, p, visible: e.show(`${p}.show`), image: e.img(`${p}.image`, s.image), action: e.t(`${p}.button`, s.action),
      eyebrow: live ? e.t(`${p}.eyebrowLive`, "LIVE NOW") : e.t(`${p}.eyebrow`, s.eyebrow),
      title: live ? e.t(`${p}.titleLive`, "Sloane is live now") : e.t(`${p}.title`, s.title),
      detail: live ? e.t(`${p}.detailLive`, "Tap to join the live room.") : e.long(`${p}.detail`, s.detail) };
  }), (s) => s.p).filter((s) => s.visible) : [];
  const slideCount = Math.max(slides.length, 1);

  useEffect(() => {
    reducedMotion.current = false;
    void fetchVideoFeed().then((feed) => setVideos(feed.items.filter((item) => item.status === "published"))).catch(() => undefined);
    void fetchNewsFeed().then((feed) => setNews(feed.items.filter((item) => item.status === "published"))).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (pageKey !== "home" || reducedMotion.current) return;
    const timer = window.setInterval(() => {
      setTransitioning(true);
      setActiveSlide((current) => (current + 1) % slideCount);
      window.setTimeout(() => setTransitioning(false), 650);
    }, 4800);
    return () => window.clearInterval(timer);
  }, [pageKey, slideCount]);

  const goToSlide = (index: number) => {
    setTransitioning(true);
    setActiveSlide(index);
    window.setTimeout(() => setTransitioning(false), 650);
  };

  if (pageKey === "landing") return (
    <div className="sloane-glo landing">
      <video className="sloane-glo-landing-video" src={e.link("glo.landing.background.video", landingVideo.url)} poster={e.img("glo.landing.background.poster", landingPoster.url)} autoPlay loop muted playsInline aria-hidden="true" />
      <div className="sloane-glo-landing-wash" />
      <div className="sloane-glo-landing-content" {...e.tag("glo.landing.intro")}>
        <div className="sloane-glo-brand"><span>{e.t("glo.landing.brand.top", "SLOANE")}</span><strong>{e.t("glo.landing.brand.middle", "Glo")}</strong><span>{e.t("glo.landing.brand.bottom", "STEPHENS")}</span></div>
        <p className="sloane-glo-kicker">{e.t("glo.landing.intro.eyebrow", "THE OFFICIAL FAN EXPERIENCE")}</p>
        <h1>{e.long("glo.landing.intro.name", "SLOANE\nSTEPHENS").split("\n").map((line, i, all) => <span key={i}>{line}{i < all.length - 1 ? <br /> : null}</span>)}</h1>
        <p className="sloane-glo-landing-copy">{e.long("glo.landing.intro.description", "Welcome to my world. The stories, the moments, and everything in between — together.")}</p>
        <Button className="sloane-glo-primary" onClick={onCta}>{e.t("glo.landing.join.button", "JOIN MY CIRCLE")} <ArrowRight size={17} /></Button>
        <p className="sloane-glo-fine">{e.long("glo.landing.join.consent", "By joining, you agree to receive updates from Sloane Stephens.")}</p>
        <div className="sloane-glo-benefits"><span><Sparkles size={17} /> {e.t("glo.landing.benefits.first", "EXCLUSIVE ACCESS")}</span><span><Play size={17} /> {e.t("glo.landing.benefits.second", "BEHIND THE SCENES")}</span><span><Gift size={17} /> {e.t("glo.landing.benefits.third", "FIRST TO KNOW")}</span></div>
        <div className="sloane-glo-member-line"><span className="sloane-glo-avatar-stack">{[0, 1, 2, 3].map((face) => <i key={face} style={{ backgroundImage: `url(${fanFaces})`, backgroundPosition: `${face * (100 / 3)}% 0%` }} />)}</span><span>{e.t("glo.landing.members.text", "Join the circle of fans following along")}</span></div>
        <p className="sloane-glo-kicker sloane-glo-explore-label">{e.t("glo.landing.explore.heading", "EXPLORE MORE")}</p>
        <div className="sloane-glo-explore">
          {e.order("glo.landing.exploreList", exploreLinks.map((x, i) => ({ ...x, i })), (x) => `glo.landing.explore${x.i + 1}`).map((item) => { const i = item.i; const p = `glo.landing.explore${i + 1}`; if (!e.show(`${p}.show`)) return null; return <a {...e.tag(p, "glo.landing.exploreList")} href={e.link(`${p}.link`, item.href)} target="_blank" rel="noreferrer" key={item.title}><img src={e.img(`${p}.image`, item.image)} alt="" /><span><strong>{e.t(`${p}.title`, item.title)}</strong><small>{e.t(`${p}.subtitle`, item.sub)}</small></span><ExternalLink size={15} /></a>; })}
        </div>
      </div>
    </div>
  );

  if (pageKey === "youreIn") return (
    <div className="sloane-glo sloane-glo-joined">
      <img src={e.img("glo.joined.image", welcome.url)} alt="Welcome to the Glo Circle. Exclusive access unlocked. You're officially in." />
      <Button className="sloane-glo-primary" onClick={onCta}>{e.t("glo.joined.button", "ENTER THE CIRCLE")} <ArrowRight size={17} /></Button>
    </div>
  );

  if (pageKey === "home") return (
    <div className="sloane-glo sloane-glo-scroll">
      <header className="sloane-glo-home-header"><span className="sloane-glo-brand"><span>{e.t("glo.home.brand.top", "SLOANE")}</span><strong>{e.t("glo.home.brand.middle", "Glo")}</strong><span>{e.t("glo.home.brand.bottom", "STEPHENS")}</span></span><span className="sloane-glo-header-mark">{e.t("glo.home.brand.mark", "THE CIRCLE")}</span></header>
      <div className="sloane-glo-home-intro" {...e.tag("glo.home.intro")}><p className="sloane-glo-kicker">{e.t("glo.home.intro.eyebrow", "YOUR FRONT ROW SEAT")}</p><h1>{e.t("glo.home.intro.title", "Welcome to")} <em>{e.t("glo.home.intro.highlight", "the Glo.")}</em></h1><p>{e.long("glo.home.intro.description", "Everything Sloane, all in one place.")}</p></div>
      <div className="sloane-glo-carousel" aria-label="Featured stories">
        <div ref={railRef} className="sloane-glo-carousel-track" style={{ transform: `translateX(-${(activeSlide % slideCount) * 100}%)`, transition: reducedMotion.current ? "none" : undefined }}>
          {slides.map((slide) => <div className="sloane-glo-slide" key={slide.id} {...e.tag(slide.p, "glo.home.slides")}>
            <img src={slide.image} alt="" />
            <span className="sloane-glo-slide-wash" />
            <div className="sloane-glo-slide-copy"><small>{slide.eyebrow}</small><h2>{slide.title}</h2><p>{slide.detail}</p><Button className="sloane-glo-slide-cta" onClick={() => onNavigate(slide.target)}>{slide.action} <ArrowRight size={14} /></Button></div>
          </div>)}
        </div>
      </div>
      <div className="sloane-glo-dots" aria-label="Choose featured story">{slides.map((slide, i) => <Button variant="ghost" size="icon" key={slide.id} aria-label={`Show ${slide.title}`} aria-current={activeSlide % slideCount === i ? "true" : undefined} onClick={() => goToSlide(i)}><span /></Button>)}</div>
      <div className="sloane-glo-section-heading"><h2>{e.t("glo.home.explore.heading", "Explore the circle")}</h2><span>{transitioning ? "MOVING" : e.t("glo.home.explore.tag", "DISCOVER MORE")}</span></div>
      <div className="sloane-glo-tile-grid">{e.order("glo.home.tiles", homeTiles.map((x, i) => ({ ...x, i })), (x) => `glo.home.tile${x.i + 1}`).map((tile) => { const i = tile.i; const p = `glo.home.tile${i + 1}`; if (!e.show(`${p}.show`)) return null; return <Button variant="ghost" key={tile.title} {...e.tag(p, "glo.home.tiles")} onClick={() => onNavigate(tile.page)}><img src={e.img(`${p}.image`, tile.image)} alt="" /><span>{e.t(`${p}.title`, tile.title)}<ChevronRight size={15} /></span></Button>; })}</div>
      <div className="sloane-glo-section-heading"><h2>{e.t("glo.home.stayClose.heading", "Stay close")}</h2></div>
      <div className="sloane-glo-social-links"><a href={e.link("glo.home.stayClose.instagramLink", "https://www.instagram.com/sloanestephens/")} target="_blank" rel="noreferrer"><Instagram size={18} /> {e.t("glo.home.stayClose.instagramLabel", "Instagram")} <ExternalLink size={14} /></a><Button variant="ghost" onClick={() => onNavigate("live")}><Radio size={18} /> {e.t("glo.home.stayClose.liveLabel", "Live room")} <ArrowRight size={14} /></Button><a href={e.link("glo.home.stayClose.youtubeLink", "https://www.youtube.com/results?search_query=Sloane+Stephens")} target="_blank" rel="noreferrer"><Youtube size={18} /> {e.t("glo.home.stayClose.youtubeLabel", "YouTube")} <ExternalLink size={14} /></a></div>
    </div>
  );

  if (pageKey === "newsGate") return <div className="sloane-glo sloane-glo-scroll sloane-glo-detail"><GloHeader prefix="glo.news" image={newsPortrait.url} title="LATEST NEWS" accent="& EVENTS" subtitle="Stay up to date with everything Sloane. News, events, and exclusive updates."/><div className="sloane-glo-segments"><span>All</span><span>Newsletters</span><span>Events</span></div></div>;

  if (pageKey === "social") {
    const links = socialLinks.map((link, i) => ({ ...link, url: e.link(`glo.social.platform${i + 1}.link`, link.url), name: e.t(`glo.social.platform${i + 1}.label`, link.label) }));
    const current = links.find((link) => link.label === socialFilter) ?? links[0];
    return <div className="sloane-glo sloane-glo-scroll sloane-glo-detail"><GloHeader prefix="glo.social" image={socialPortrait.url} title="STAY" accent="CONNECTED" subtitle="Follow every post, video, stream and update across Sloane's world."/><div className="sloane-glo-segments sloane-glo-social-segments" role="tablist" aria-label="Social platform">{links.map((link) => <Button key={link.label} role="tab" aria-selected={socialFilter === link.label} variant="ghost" onClick={() => setSocialFilter(link.label)}>{link.name}</Button>)}</div>{socialFilter === "Instagram" ? <div className="sloane-glo-photo-grid">{e.order("glo.social.photos", socialPhotos.map((x, i) => ({ photo: x, i })), (x) => `glo.social.photo${x.i + 1}`).map(({ photo, i }) => { const p = `glo.social.photo${i + 1}`; if (!e.show(`${p}.show`)) return null; return <a key={photo.url} {...e.tag(p, "glo.social.photos")} href={e.link(`${p}.link`, links[0].url)} target="_blank" rel="noreferrer" aria-label={`Open Instagram post ${i + 1}`}><img src={e.img(`${p}.image`, photo.url)} alt={`Instagram post ${i + 1}`} loading="lazy" /></a>; })}</div> : <p className="sloane-glo-empty">{e.t("glo.social.empty.text", "See Sloane's latest on")} {current.name}.</p>}<a className="sloane-glo-platform-link" href={current.url} target="_blank" rel="noreferrer">{e.t("glo.social.viewButton.text", "VIEW SLOANE ON")} {current.name.toUpperCase()} <ExternalLink size={13}/></a></div>;
  }

  if (pageKey === "videos") {
    const examples = e.order("glo.videos.list", videoExamples.map((v, i) => { const p = `glo.videos.video${i + 1}`; return { ...v, p, visible: e.show(`${p}.show`), title: e.t(`${p}.title`, v.title), meta: e.t(`${p}.details`, v.meta), thumbnail: e.img(`${p}.thumbnail`, v.thumbnail), videoUrl: e.link(`${p}.link`, v.videoUrl) }; }), (v) => v.p).filter((v) => v.visible);
    const feedVideos = videos.map((item) => ({ p: "", id: item.id, title: item.title, thumbnail: item.thumbnail ? resolveVideoAssetUrl(item.thumbnail) : videoOne.url, videoUrl: item.videoUrl, meta: `${item.duration || "EXCLUSIVE"} · ${item.date || "VIDEO"}` }));
    const entries = videoFilter === "YouTube" ? examples : videoFilter === "Exclusive" ? feedVideos : [];
    return <div className="sloane-glo sloane-glo-scroll sloane-glo-detail"><GloHeader prefix="glo.videos" image={videoPortrait.url} title="SLOANE" accent="VIDEOS" subtitle="Clips, YouTube uploads, and members-only videos from the Glo Circle."/><div className="sloane-glo-segments" role="tablist" aria-label="Video categories">{["YouTube", "Exclusive", "Past lives"].map((filter) => <Button role="tab" aria-selected={videoFilter === filter} key={filter} variant="ghost" onClick={() => setVideoFilter(filter)}>{filter}</Button>)}</div><div className="sloane-glo-entry-list">{entries.length ? entries.map((video) => <a key={video.id} {...(video.p ? e.tag(video.p, "glo.videos.list") : {})} className="sloane-glo-entry" href={video.videoUrl || undefined} target="_blank" rel="noreferrer"><span className="sloane-glo-entry-thumb"><img src={video.thumbnail} alt=""/><Play size={15} fill="currentColor"/></span><span className="sloane-glo-entry-copy"><strong>{video.title}</strong><small>{video.meta}</small></span></a>) : <p className="sloane-glo-empty">{videoFilter === "Past lives" ? e.t("glo.videos.empty.pastLives", "Past live sessions will appear here.") : e.t("glo.videos.empty.exclusive", "Exclusive videos will appear here.")}</p>}</div></div>;
  }

  if (pageKey === "news") {
    const examples = e.order("glo.news.list", newsExamples.map((n, i) => { const p = `glo.news.story${i + 1}`; return { ...n, p, visible: e.show(`${p}.show`), title: e.t(`${p}.title`, n.title), description: e.long(`${p}.description`, n.description), thumbnail: e.img(`${p}.thumbnail`, n.thumbnail) }; }), (n) => n.p).filter((n) => n.visible);
    const feedNews = news.map((item) => ({ p: "", id: item.id, title: item.title, description: item.description, thumbnail: item.thumbnail ? resolveNewsAssetUrl(item.thumbnail) : newsSlide.url, category: item.category }));
    const entries = [...examples, ...feedNews].filter((item) => newsFilter === "All" || (newsFilter === "Newsletters" ? item.category === "newsletters" : item.category !== "newsletters"));
    return <div className="sloane-glo sloane-glo-scroll sloane-glo-detail"><GloHeader prefix="glo.news" image={newsPortrait.url} title="LATEST NEWS" accent="& EVENTS" subtitle="Stay up to date with everything Sloane. News, events, and exclusive updates."/><div className="sloane-glo-segments" role="tablist" aria-label="News categories">{["All", "Newsletters", "Events"].map((filter) => <Button role="tab" aria-selected={newsFilter === filter} key={filter} variant="ghost" onClick={() => setNewsFilter(filter)}>{filter}</Button>)}</div><div className="sloane-glo-entry-list">{entries.map((item) => <article key={item.id} {...(item.p ? e.tag(item.p, "glo.news.list") : {})} className="sloane-glo-entry"><span className="sloane-glo-entry-thumb"><img src={item.thumbnail} alt=""/></span><span className="sloane-glo-entry-copy"><strong>{item.title}</strong><small>{item.description}</small></span></article>)}</div></div>;
  }

  if (pageKey === "foundation") return <div className="sloane-glo sloane-glo-scroll sloane-glo-detail"><GloHeader prefix="glo.foundation" image={foundationPortrait.url} title="JOIN THE" accent="MOVEMENT" subtitle="The Sloane Stephens Foundation changes lives through education, access, and opportunity."/><div className="sloane-glo-foundation"><p className="sloane-glo-foundation-intro">{e.long("glo.foundation.intro.text", "Using tennis and education to change the narrative of poverty, health inequity, and educational underdevelopment — one student, one community at a time.")}<small>{e.t("glo.foundation.intro.caption", "SLOANE STEPHENS FOUNDATION · EST. 2013")}</small></p><div className="sloane-glo-stats">{foundationStats.map(([value, label], i) => e.show(`glo.foundation.stat${i + 1}.show`) ? <span key={label}><strong>{e.t(`glo.foundation.stat${i + 1}.value`, value)}</strong><small>{e.t(`glo.foundation.stat${i + 1}.label`, label)}</small></span> : null)}</div><h2>{e.t("glo.foundation.getInvolved.heading", "GET INVOLVED")}</h2><div className="sloane-glo-foundation-grid">{e.order("glo.foundation.cards", foundationCards.map((x, i) => ({ ...x, i })), (x) => `glo.foundation.card${x.i + 1}`).map(({icon: Icon, i, ...card}) => { const p = `glo.foundation.card${i + 1}`; if (!e.show(`${p}.show`)) return null; return <a key={card.title} {...e.tag(p, "glo.foundation.cards")} href={e.link(`${p}.link`, card.url)} target="_blank" rel="noreferrer"><Icon size={19}/><strong>{e.t(`${p}.title`, card.title)}</strong><p>{e.long(`${p}.text`, card.text)}</p><small>{e.t(`${p}.button`, card.cta)} ↗</small></a>; })}</div><h2>{e.t("glo.foundation.focus.heading", "OUR FOCUS")}</h2><div className="sloane-glo-focus">{e.order("glo.foundation.focusList", foundationFocus.map((x, i) => ({ ...x, i })), (x) => `glo.foundation.focus${x.i + 1}`).map(({icon: Icon, i, ...item}) => { const p = `glo.foundation.focus${i + 1}`; if (!e.show(`${p}.show`)) return null; return <div key={item.title} {...e.tag(p, "glo.foundation.focusList")}><Icon size={20}/><span><strong>{e.t(`${p}.title`, item.title)}</strong><p>{e.long(`${p}.text`, item.text)}</p></span></div>; })}</div><a className="sloane-glo-foundation-cta" href={e.link("glo.foundation.visitButton.link", "https://www.sloanestephensfoundation.org/")} target="_blank" rel="noreferrer">{e.t("glo.foundation.visitButton.text", "VISIT THE FOUNDATION")} <ExternalLink size={14}/></a></div></div>;

  return <div className="sloane-glo-generic"><SloaneFanPage pageKey={pageKey} liveState={liveState} onNavigate={onNavigate} /></div>;
}
