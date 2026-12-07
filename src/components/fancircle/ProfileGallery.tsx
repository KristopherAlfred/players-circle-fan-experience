import { useState } from "react";
import { Grid3X3, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { PREVIEW_POSTS, PREVIEW_PROFILE_MOMENTS } from "@/lib/fancircle/previewFixtures";
import { Composer, PostCard } from "./SocialControls";

export function ProfileGallery({ handle, own }: { handle: string; own: boolean }) {
  const [view, setView] = useState("grid");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const posts = PREVIEW_POSTS.filter(post => post.author.handle === handle);
  const moments = own || handle === "mayaj" ? PREVIEW_PROFILE_MOMENTS : posts;
  const selected = moments.find(post => post.id === selectedId);
  return <section className="fc-profile-gallery"><div className="fc-gallery-heading"><div><p className="fc-eyebrow">THE MOMENTS THAT MAKE YOU</p><h2>Game-day collection</h2></div><div role="tablist" aria-label="Profile view"><Button variant="ghost" size="icon" role="tab" aria-label="Photo grid" aria-selected={view === "grid"} className={view === "grid" ? "fc-active" : ""} onClick={() => setView("grid")}><Grid3X3 /></Button><Button variant="ghost" size="icon" role="tab" aria-label="Post feed" aria-selected={view === "feed"} className={view === "feed" ? "fc-active" : ""} onClick={() => setView("feed")}><Layers /></Button></div></div><span className="fc-fixture-label">Sample moments · not published posts</span>{view === "grid" ? <div className="fc-profile-photo-grid">{moments.map(post => <Button variant="ghost" className="fc-profile-tile" key={post.id} aria-label={`Open moment: ${post.text}`} onClick={() => setSelectedId(post.id)}><img src={post.image} alt="Game-day moment" /><Layers size={16} /><span>GAME DAY</span></Button>)}</div> : posts.map(post => <PostCard key={post.id} post={post} />)}{own && <Composer />}<Dialog open={Boolean(selected)} onOpenChange={open => { if (!open) setSelectedId(null); }}><DialogContent className="fc-app fc-gallery-dialog"><DialogTitle>Game-day moment</DialogTitle>{selected && <PostCard post={selected} />}</DialogContent></Dialog></section>;
}