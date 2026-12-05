import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, ExternalLink, Instagram, LockKeyhole, Play, Youtube } from "lucide-react";
import type { ExperiencePageKeyName } from "@/lib/experienceConfig";
import type { LivePublicState } from "@/lib/liveApi";
import { fetchVideoFeed, resolveVideoAssetUrl, type ExclusiveVideoItem } from "@/lib/videosApi";
import { fetchNewsFeed, resolveNewsAssetUrl, type NewsItem } from "@/lib/newsApi";
import { fetchDocAndGloFeed, formatDocAndGloPrice, resolveDocAndGloAssetUrl, type DocAndGloProduct } from "@/lib/docAndGloApi";
import { Button } from "@/components/ui/button";
import { useEditable } from "./EditableContent";
import sloaneCourt from "@/assets/sloane-court-editorial-refined.jpg";
import sloaneArrival from "@/assets/sloane-arrival-editorial-refined.jpg";
import sloaneServe from "@/assets/sloane-serve-editorial-refined.jpg";
import sloaneFoundation from "@/assets/sloane-foundation-editorial-refined.jpg";
import deodorantProduct from "@/assets/doc-glo-products/deodorant.jpg";
import bodyLotionProduct from "@/assets/doc-glo-products/body-lotion.jpg";
import bodyMistProduct from "@/assets/doc-glo-products/body-mist.jpg";
import bodyScrubProduct from "@/assets/doc-glo-products/body-scrub.jpg";
import shampooProduct from "@/assets/doc-glo-products/shampoo.jpg";
import conditionerProduct from "@/assets/doc-glo-products/conditioner.jpg";
import essentialsDuoProduct from "@/assets/doc-glo-products/essentials-duo.jpg";

const socialProfiles = [
  { label: "Instagram", handle: "@sloanestephens", url: "https://www.instagram.com/sloanestephens/", icon: Instagram, image: sloaneArrival },
  { label: "TikTok", handle: "@sloanestephens", url: "https://www.tiktok.com/@sloanestephens", icon: Play, image: sloaneCourt },
  { label: "X", handle: "@SloaneStephens", url: "https://x.com/SloaneStephens", icon: ArrowRight, image: sloaneServe },
  { label: "YouTube", handle: "Sloane Stephens", url: "https://www.youtube.com/results?search_query=Sloane+Stephens", icon: Youtube, image: sloaneFoundation },
  { label: "Facebook", handle: "Sloane Stephens", url: "https://www.facebook.com/SloaneStephens/", icon: ArrowRight, image: sloaneArrival },
];

const fallbackVideos: ExclusiveVideoItem[] = [
  { id: "v1", title: "The work between tournaments", description: "A closer look at the training week.", thumbnail: sloaneCourt, videoUrl: "https://www.youtube.com/results?search_query=Sloane+Stephens+training", duration: "06:18", date: "Latest", publishedAt: "", status: "published", order: 0, source: "manual" },
  { id: "v2", title: "Inside a match-day routine", description: "Preparation, recovery and the moments between.", thumbnail: sloaneArrival, videoUrl: "https://www.youtube.com/results?search_query=Sloane+Stephens+interview", duration: "08:42", date: "Exclusive", publishedAt: "", status: "published", order: 1, source: "manual" },
  { id: "v3", title: "Point construction, explained", description: "Patterns and decisions from the baseline.", thumbnail: sloaneServe, videoUrl: "https://www.youtube.com/results?search_query=Sloane+Stephens+highlights", duration: "04:10", date: "Match film", publishedAt: "", status: "published", order: 2, source: "manual" },
];

const fallbackNews: NewsItem[] = [
  { id: "n1", title: "Sincerely, Sloane: the latest letter", description: "Tour notes, honest reflections and what comes next.", body: "", thumbnail: sloaneServe, date: "Latest issue", publishedAt: "", category: "newsletters", href: "https://sloanestephens.com/", status: "published", order: 0, source: "manual" },
  { id: "n2", title: "Building confidence through access", description: "A new chapter from the Sloane Stephens Foundation.", body: "", thumbnail: sloaneFoundation, date: "Foundation", publishedAt: "", category: "news", href: "https://sloanestephensfoundation.org/", status: "published", order: 1, source: "manual" },
  { id: "n3", title: "Life between the matches", description: "The routines that keep the season moving.", body: "", thumbnail: sloaneArrival, date: "On tour", publishedAt: "", category: "insights", href: "https://sloanestephens.com/", status: "published", order: 2, source: "manual" },
];

const fallbackProducts: DocAndGloProduct[] = [
  ["p1", "No. 3161 Game Changing Deodorant", "$18", "Body", deodorantProduct],
  ["p2", "Think Rich Luxe Body Lotion", "$30", "Body", bodyLotionProduct],
  ["p3", "24/7 Hustle Deodorizing Body Mist", "$22", "Body", bodyMistProduct],
  ["p4", "Big Money Glo Cooling Body Scrub", "$30", "Body", bodyScrubProduct],
  ["p5", "Scalp Shift Resetting Shampoo", "$48", "Hair", shampooProduct],
  ["p6", "Strand Strong Conditioner", "$48", "Hair", conditionerProduct],
  ["p7", "Deodorizing Essentials Duo", "$32", "Bundles", essentialsDuoProduct],
].map(([id, title, price, productType, thumbnail], order) => ({ id, title, subtitle: "Doc & Glo", description: "Clean body care made to move.", price: price.replace("$", ""), currency: "USD", thumbnail, shopUrl: "https://docandglo.com/collections/all", shopifyProductId: "", productType, status: "published", enabled: true, featured: order < 2, order, publishedAt: "", source: "manual" }));

function Header({ prefix, eyebrow, title, image }: { prefix: string; eyebrow: string; title: string; image: string }) {
  const e = useEditable();
  return <header className="sloane-page-hero" {...e.tag(`${prefix}.header`)}><img src={e.img(`${prefix}.header.photo`, image)} alt="Sloane Stephens" /><div className="sloane-page-hero-wash" /><div><span>{e.t(`${prefix}.header.eyebrow`, eyebrow)}</span><h1>{e.t(`${prefix}.header.title`, title)}</h1></div></header>;
}

export function SloaneFanPage({ pageKey, liveState, onNavigate }: { pageKey: ExperiencePageKeyName; liveState: LivePublicState | null; onNavigate: (key: ExperiencePageKeyName) => void }) {
  const e = useEditable();
  const [rawVideos, setVideos] = useState(fallbackVideos);
  const [rawNews, setNews] = useState(fallbackNews);
  const [rawProducts, setProducts] = useState(fallbackProducts);
  const [newsFilter, setNewsFilter] = useState("All");
  const [productFilter, setProductFilter] = useState("All");
  const [unlockItem, setUnlockItem] = useState<NewsItem | null>(null);
  const activityRail = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void fetchVideoFeed().then((feed) => { const items = feed.items.filter((item) => item.status === "published"); if (items.length) setVideos(items); }).catch(() => undefined);
    void fetchNewsFeed().then((feed) => { const items = feed.items.filter((item) => item.status === "published"); if (items.length) setNews(items); }).catch(() => undefined);
    void fetchDocAndGloFeed().then((feed) => { const items = feed.items.filter((item) => item.status === "published" && item.enabled); if (items.length) setProducts(items); }).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (pageKey !== "home" || !activityRail.current || false) return;
    const timer = window.setInterval(() => {
      const rail = activityRail.current;
      if (!rail) return;
      const atEnd = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 12;
      rail.scrollTo({ left: atEnd ? 0 : rail.scrollLeft + rail.clientWidth * 0.88, behavior: "smooth" });
    }, 4200);
    return () => window.clearInterval(timer);
  }, [pageKey]);

  const videos = pageKey === "videos" ? e.order("sloane.videos.list", rawVideos.map((item, i) => { const p = `sloane.videos.video${i + 1}`; return { ...item, p, visible: e.show(`${p}.show`), title: e.t(`${p}.title`, item.title), description: e.long(`${p}.description`, item.description), date: e.t(`${p}.label`, item.date), duration: e.t(`${p}.duration`, item.duration), videoUrl: e.link(`${p}.link`, item.videoUrl), thumbnail: e.img(`${p}.thumbnail`, item.thumbnail ? resolveVideoAssetUrl(item.thumbnail) : [sloaneCourt, sloaneArrival, sloaneServe][i % 3]) }; }), (v) => v.p).filter((v) => v.visible) : rawVideos.map((v) => ({ ...v, p: "" }));
  const news = pageKey === "news" ? e.order("sloane.news.list", rawNews.map((item, i) => { const p = `sloane.news.story${i + 1}`; return { ...item, p, visible: e.show(`${p}.show`), title: e.t(`${p}.title`, item.title), description: e.long(`${p}.description`, item.description), date: e.t(`${p}.label`, item.date || item.category), href: e.link(`${p}.link`, item.href), thumbnail: e.img(`${p}.thumbnail`, item.thumbnail ? resolveNewsAssetUrl(item.thumbnail) : sloaneServe) }; }), (n) => n.p).filter((n) => n.visible) : rawNews.map((n) => ({ ...n, p: "" }));
  const products = pageKey === "docAndGlo" ? e.order("sloane.shop.list", rawProducts.map((item, i) => { const p = `sloane.shop.product${i + 1}`; return { ...item, p, visible: e.show(`${p}.show`), title: e.t(`${p}.name`, item.title), price: e.t(`${p}.price`, formatDocAndGloPrice(item.price, item.currency)), productType: e.t(`${p}.category`, item.productType || "Body"), shopUrl: e.link(`${p}.link`, item.shopUrl || "https://docandglo.com/collections/all"), thumbnail: e.img(`${p}.photo`, item.thumbnail ? resolveDocAndGloAssetUrl(item.thumbnail) : fallbackProducts[i % fallbackProducts.length].thumbnail) }; }), (x) => x.p).filter((x) => x.visible) : rawProducts.map((x) => ({ ...x, p: "" }));

  const visibleNews = newsFilter === "All" ? news : news.filter((item) => item.category === newsFilter);
  const productTypes = ["All", ...Array.from(new Set(products.map((item) => item.productType || "Body")))];
  const visibleProducts = productFilter === "All" ? products : products.filter((item) => (item.productType || "Body") === productFilter);

  if (pageKey === "home") {
    const liveTitle = liveState?.isLive ? "Sloane is live now" : liveState?.session?.status === "scheduled" ? (liveState.title || "Live session coming up") : "Live from the circle";
    const base = [
      { kicker: liveState?.isLive ? "LIVE NOW" : "LIVE", title: liveTitle, copy: liveState?.isLive ? "Tap to join the room" : "Watch live sessions and player Q&As", image: sloaneServe, page: "live" as const },
      { kicker: "NEW FILM", title: rawVideos[0]?.title || fallbackVideos[0].title, copy: "Watch the latest exclusive", image: rawVideos[0]?.thumbnail ? resolveVideoAssetUrl(rawVideos[0].thumbnail) : sloaneCourt, page: "videos" as const },
      { kicker: "LATEST NEWS", title: rawNews[0]?.title || fallbackNews[0].title, copy: "Read the newest letter", image: rawNews[0]?.thumbnail ? resolveNewsAssetUrl(rawNews[0].thumbnail) : sloaneArrival, page: "news" as const },
      { kicker: "DOC & GLO", title: rawProducts[0]?.title || fallbackProducts[0].title, copy: "Shop the latest drop", image: rawProducts[0]?.thumbnail ? resolveDocAndGloAssetUrl(rawProducts[0].thumbnail) : sloaneArrival, page: "docAndGlo" as const },
    ];
    const cards = e.order("sloane.home.cards", base.map((c, i) => { const p = `sloane.home.card${i + 1}`; return { ...c, p, visible: e.show(`${p}.show`), kicker: e.t(`${p}.eyebrow`, c.kicker), title: e.t(`${p}.title`, c.title), copy: e.t(`${p}.description`, c.copy), image: e.img(`${p}.image`, c.image) }; }), (c) => c.p).filter((c) => c.visible);
    const tiles = [["videos", "Exclusive videos", sloaneCourt], ["news", "Latest news", sloaneServe], ["social", "Stay connected", sloaneArrival], ["docAndGlo", "Doc & Glo", sloaneFoundation]] as const;
    return <div className="sloane-runtime-scroll"><Header prefix="sloane.home" eyebrow="THE CIRCLE" title="Welcome back." image={sloaneArrival} /><section className="sloane-section"><div className="sloane-section-title"><span>{e.t("sloane.home.rail.heading", "Happening now")}</span><small>{e.t("sloane.home.rail.hint", "Swipe")}</small></div><div ref={activityRail} className="sloane-activity-rail">{cards.map((card, i) => <Button variant="ghost" key={card.p} {...e.tag(card.p, "sloane.home.cards")} className="sloane-activity-card" onClick={() => onNavigate(card.page)}><img src={card.image} alt="" /><span className="sloane-card-wash" /><span className="sloane-activity-copy"><small>{card.kicker}</small><strong>{card.title}</strong><em>{card.copy}</em></span><ArrowRight /></Button>)}</div></section><section className="sloane-section"><div className="sloane-section-title"><span>{e.t("sloane.home.grid.heading", "Inside the circle")}</span></div><div className="sloane-home-grid">{e.order("sloane.home.tiles", tiles.map((t, i) => [...t, i] as const), (t) => `sloane.home.tile${t[3] + 1}`).map(([page, label, image, i]) => { const p = `sloane.home.tile${i + 1}`; if (!e.show(`${p}.show`)) return null; return <Button key={page} {...e.tag(p, "sloane.home.tiles")} variant="ghost" onClick={() => onNavigate(page)}><img src={e.img(`${p}.image`, image)} alt="" /><span>{e.t(`${p}.title`, label)}</span></Button>; })}</div></section></div>;
  }

  if (pageKey === "social") return <div className="sloane-runtime-scroll"><Header prefix="sloane.social" eyebrow="STAY CONNECTED" title="Sloane, everywhere." image={sloaneArrival} /><section className="sloane-social-grid">{e.order("sloane.social.list", socialProfiles.map((s, i) => ({ ...s, i })), (s) => `sloane.social.profile${s.i + 1}`).map(({ label, handle, url, icon: Icon, image, i }) => { const p = `sloane.social.profile${i + 1}`; if (!e.show(`${p}.show`)) return null; return <a key={label} {...e.tag(p, "sloane.social.list")} href={e.link(`${p}.link`, url)} target="_blank" rel="noreferrer" className="sloane-social-card"><img src={e.img(`${p}.image`, image)} alt="" /><span className="sloane-card-wash"/><span><Icon size={15}/><strong>{e.t(`${p}.platform`, label)}</strong><small>{e.t(`${p}.handle`, handle)}</small></span><ExternalLink size={13}/></a>; })}</section></div>;

  if (pageKey === "videos") return <div className="sloane-runtime-scroll"><Header prefix="sloane.videos" eyebrow="SLOANE VIDEOS" title="Press play." image={sloaneCourt} /><section className="sloane-list">{videos.map((item, index) => <a key={item.id} {...e.tag(item.p, "sloane.videos.list")} href={item.videoUrl || "#"} target="_blank" rel="noreferrer" className={`sloane-video-row ${index === 0 ? "is-featured" : ""}`}><img src={item.thumbnail} alt=""/><span className="sloane-video-play"><Play size={13} fill="currentColor"/></span><span><small>{item.date || "Exclusive"}{item.duration ? ` · ${item.duration}` : ""}</small><strong>{item.title}</strong><em>{item.description}</em></span></a>)}</section></div>;

  if (pageKey === "news") return <div className="sloane-runtime-scroll"><Header prefix="sloane.news" eyebrow="LATEST NEWS & EVENTS" title="From Sloane." image={sloaneServe} /><div className="sloane-filter-rail">{[["All","All"],["Letters","newsletters"],["Insights","insights"],["News","news"]].map(([label,value]) => <Button size="sm" variant="ghost" key={value} data-active={newsFilter === value} onClick={() => setNewsFilter(value)}>{label}</Button>)}</div><section className="sloane-list">{visibleNews.map((item) => <Button variant="ghost" key={item.id} {...e.tag(item.p, "sloane.news.list")} className="sloane-news-row" onClick={() => setUnlockItem(item)}><img src={item.thumbnail} alt=""/><span><small>{item.date}</small><strong>{item.title}</strong><em>{item.description}</em></span><LockKeyhole size={14}/></Button>)}</section>{unlockItem ? <NewsletterUnlock item={unlockItem} onClose={() => setUnlockItem(null)} /> : null}</div>;

  if (pageKey === "docAndGlo") return <div className="sloane-runtime-scroll"><Header prefix="sloane.shop" eyebrow="DOC & GLO" title="Clean care in motion." image={sloaneArrival} /><div className="sloane-filter-rail">{productTypes.map((type) => <Button size="sm" variant="ghost" key={type} data-active={productFilter === type} onClick={() => setProductFilter(type)}>{type}</Button>)}</div><section className="sloane-product-grid">{visibleProducts.map((item) => <a key={item.id} {...e.tag(item.p, "sloane.shop.list")} href={item.shopUrl} target="_blank" rel="noreferrer" className="sloane-product-card"><div><img src={item.thumbnail} alt={item.title} loading="lazy" width={384} height={768}/></div><small>{item.productType || "BODY CARE"}</small><strong>{item.title}</strong><span>{item.price}</span></a>)}</section></div>;

  if (pageKey === "profile") return <div className="sloane-runtime-scroll"><Header prefix="sloane.profile" eyebrow="YOUR MEMBERSHIP" title="The Circle." image={sloaneFoundation} /><section className="sloane-profile-panel" {...e.tag("sloane.profile.panel")}><span className="sloane-member-check"><Check size={18}/></span><h2>{e.t("sloane.profile.panel.title", "Circle member")}</h2><p>{e.long("sloane.profile.panel.description", "Your exclusive film, news, live sessions and drops are ready.")}</p><Button variant="outline" onClick={() => onNavigate("docAndGlo")}>{e.t("sloane.profile.panel.button", "Shop Doc & Glo")}</Button></section></div>;
  return null;
}

function NewsletterUnlock({ item, onClose }: { item: NewsItem; onClose: () => void }) {
  const e = useEditable();
  return <div className="sloane-modal-backdrop" role="dialog" aria-modal="true" aria-label="Unlock access"><div className="sloane-unlock-card"><Button variant="ghost" size="icon" className="sloane-modal-close" onClick={onClose}>×</Button><div className="sloane-unlock-mark"><LockKeyhole size={18}/></div><small>{e.t("sloane.news.unlock.eyebrow", "THE CIRCLE EDITION")}</small><h2>{e.t("sloane.news.unlock.title", "Stories worth opening.")}</h2><p>{e.long("sloane.news.unlock.description", "Receive Sloane’s letters, tour notes and private updates before they travel anywhere else.")}</p><label>Email address<input type="email" placeholder="you@example.com" /></label><label>Mobile number <span>Optional</span><input type="tel" placeholder="(000) 000-0000" /></label><Button asChild><a href={item.href || "https://sloanestephens.com/"} target="_blank" rel="noreferrer">{e.t("sloane.news.unlock.button", "Continue to the letter")} <ArrowRight size={14}/></a></Button></div></div>;
}
