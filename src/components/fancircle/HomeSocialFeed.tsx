import { useEffect, useMemo, useState } from "react";
import { seededRandom, shuffled } from "@/lib/fancircle/shuffle";
import { Link } from "@tanstack/react-router";
import { MapPin, Play, Utensils, ArrowUpRight } from "lucide-react";
import { SAMPLE_FAN_POSTS, SAMPLE_RESTAURANTS } from "@/lib/fancircle/watchParties";
import { postsForTeamIds, type SocialPostPreview } from "@/lib/fancircle/teamMedia";
import { useFanCirclePreview } from "./PreviewContext";
import { FeedVideo } from "./FeedVideo";
import { PostActions } from "./PostEngagement";
import { teamById } from "@/lib/fancircle/teamCatalog";
import { HighlightPostCard, useHighlightPosts } from "./TeamHighlightPosts";

/** Social-style home feed. All posts, restaurants and reactions are illustrative samples. */
export function HomeSocialFeed() {
  const p = useFanCirclePreview();
  const feedTeams = [...new Set([...p.followedTeams, "team-baylor-bears", "team-dallas-cowboys"])];
  const teamFeed = postsForTeamIds(feedTeams);
  const feed: SocialPostPreview[] = [];
  const base: SocialPostPreview[] = SAMPLE_FAN_POSTS;
  for (let i = 0; i < Math.max(base.length, teamFeed.length); i++) { if (base[i]) feed.push(base[i]); if (teamFeed[i]) feed.push(teamFeed[i]); }
  // A new order on every visit, like a social feed; the seed is drawn in the browser so the first paint matches the server.
  const [seed, setSeed] = useState(0);
  useEffect(() => { setSeed(1 + Math.floor(Math.random() * 2147483646)); }, []);
  const posts = useMemo(() => seed ? shuffled(feed, seededRandom(seed)) : feed, [seed, feed.map(f => f.id).join("|")]); // eslint-disable-line react-hooks/exhaustive-deps
  const highlights = useHighlightPosts(feedTeams, "CFB", 4, true);
  return <section className="fc-home-social" aria-label="Fan feed">
    <div className="fc-rail-heading"><h2>Recommended Restaurants</h2><Link to="/watch-parties/new">Host <ArrowUpRight size={12} /></Link></div>
    <div className="fc-restaurant-rail">{SAMPLE_RESTAURANTS.map(r => <Link key={r.name} to="/watch-parties/new" className="fc-restaurant-card"><img src={r.image} alt={r.name} loading="lazy" /><div><strong>{r.name}</strong><small><Utensils size={11} />{r.detail}</small></div></Link>)}</div>
    <div className="fc-rail-heading"><h2>From the Feed</h2><span className="fc-feed-live">Fan reactions</span></div>
    {Array.from({ length: Math.max(posts.length, highlights.length) }, (_, i) => { const h = highlights[i]; const post = posts[i]; return [h && <HighlightPostCard key={h.key} post={h} />, post && <SocialPost key={post.id} post={post} />]; })}
    <p className="fc-demo-note">Sample posts, venues and reactions · not real accounts or bookings</p>
  </section>;
}

export function SocialPost({ post }: { post: SocialPostPreview }) {
  const sharePath = post.partyId ? `/watch-parties/${post.partyId}` : post.teamId ? `/teams/${post.teamId}` : "/feed";
  const logo = post.teamId ? teamById(post.teamId)?.logo : undefined;
  return <article className="fc-social-post">
      <header>{logo ? <span className="fc-social-avatar fc-social-avatar-logo"><img src={logo} alt="" loading="lazy" /></span> : <span className="fc-social-avatar">{post.author.charAt(0)}</span>}<div><strong>{post.author}</strong><small><MapPin size={10} />{post.place}</small></div></header>
      <div className="fc-social-media">{post.media.kind === "video"
        ? <><FeedVideo src={post.media.src} poster={post.media.poster} label={post.caption} reel={{ id: post.id, author: post.author, sub: post.place, caption: post.caption, sharePath, ...(logo ? { logo } : {}), ...(post.teamId ? { teamId: post.teamId } : {}) }} /><span className="fc-social-clip"><Play size={10} fill="currentColor" />Clip</span></>
        : <img src={post.media.src} alt={post.caption} loading="lazy" />}</div>
      <PostActions target={{ id: post.id, title: post.caption, sharePath }} />
      <p><strong>{post.author}</strong> {post.caption}</p>
      {post.partyId && <Link to="/watch-parties/$id" params={{ id: post.partyId }} className="fc-social-cta">View watch party <ArrowUpRight size={12} /></Link>}
    </article>;
}
