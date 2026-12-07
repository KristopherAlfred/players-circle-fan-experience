import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Heart, MessageCircle, Send, Bookmark, MapPin, Play, Utensils, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SAMPLE_FAN_POSTS, SAMPLE_RESTAURANTS } from "@/lib/fancircle/watchParties";
import { postsForTeamIds, type SocialPostPreview } from "@/lib/fancircle/teamMedia";
import { useFanCirclePreview } from "./PreviewContext";
import { FeedVideo } from "./FeedVideo";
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
  const highlights = useHighlightPosts(feedTeams, "CFB");
  return <section className="fc-home-social" aria-label="Fan feed">
    <div className="fc-rail-heading"><h2>Recommended Restaurants</h2><Link to="/watch-parties/new">Host <ArrowUpRight size={12} /></Link></div>
    <div className="fc-restaurant-rail">{SAMPLE_RESTAURANTS.map(r => <Link key={r.name} to="/watch-parties/new" className="fc-restaurant-card"><img src={r.image} alt={r.name} loading="lazy" /><div><strong>{r.name}</strong><small><Utensils size={11} />{r.detail}</small></div></Link>)}</div>
    <div className="fc-rail-heading"><h2>From the Feed</h2><span className="fc-feed-live">Fan reactions</span></div>
    {Array.from({ length: Math.max(feed.length, highlights.length) }, (_, i) => { const h = highlights[i]; const post = feed[i]; return [h && <HighlightPostCard key={h.key} post={h} />, post && <SocialPost key={post.id} post={post} />]; })}
    <p className="fc-demo-note">Sample posts, venues and reactions · not real accounts or bookings</p>
  </section>;
}

export function SocialPost({ post }: { post: SocialPostPreview }) {
  const p = useFanCirclePreview();
  const [liked, setLiked] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const logo = post.teamId ? teamById(post.teamId)?.logo : undefined;
  return <article className="fc-social-post">
      <header>{logo ? <span className="fc-social-avatar fc-social-avatar-logo"><img src={logo} alt="" loading="lazy" /></span> : <span className="fc-social-avatar">{post.author.charAt(0)}</span>}<div><strong>{post.author}</strong><small><MapPin size={10} />{post.place}</small></div></header>
      <div className="fc-social-media">{post.media.kind === "video"
        ? <><FeedVideo src={post.media.src} poster={post.media.poster} label={post.caption} /><span className="fc-social-clip"><Play size={10} fill="currentColor" />Clip</span></>
        : <img src={post.media.src} alt={post.caption} loading="lazy" />}</div>
      <div className="fc-social-actions">
        <Button variant="ghost" size="icon" aria-pressed={!!liked[post.id]} aria-label="Like" onClick={() => setLiked(s => ({ ...s, [post.id]: !s[post.id] }))}><Heart fill={liked[post.id] ? "currentColor" : "none"} /></Button>
        <Button variant="ghost" size="icon" aria-label="Comment" onClick={() => p.setNotice("Comments await the company backend connection.")}><MessageCircle /></Button>
        <Button variant="ghost" size="icon" aria-label="Share" onClick={() => p.setNotice("Sharing is a preview only.")}><Send /></Button>
        <Button variant="ghost" size="icon" className="fc-social-save" aria-pressed={!!saved[post.id]} aria-label="Save" onClick={() => setSaved(s => ({ ...s, [post.id]: !s[post.id] }))}><Bookmark fill={saved[post.id] ? "currentColor" : "none"} /></Button>
      </div>
      <p><strong>{post.author}</strong> {post.caption}</p>
      {post.partyId && <Link to="/watch-parties/$id" params={{ id: post.partyId }} className="fc-social-cta">View watch party <ArrowUpRight size={12} /></Link>}
    </article>;
}
