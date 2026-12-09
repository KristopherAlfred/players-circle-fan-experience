import { useState } from "react";
import { Grid3X3, Rows3 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { PREVIEW_POSTS } from "@/lib/fancircle/previewFixtures";
import { fanInitials, type FanMoment } from "@/lib/fancircle/fanDirectory";
import { Composer, PostCard } from "./SocialControls";

type Person = { name: string; handle: string; avatar: string };

function MomentCard({ person, moment }: { person: Person; moment: FanMoment }) {
  return <article className="fc-ig-moment">
    <header>{person.avatar ? <img src={person.avatar} alt="" /> : <span className="fc-fan-initials" aria-hidden="true">{fanInitials(person.name)}</span>}<div><strong>{person.name}</strong><small>@{person.handle} · Sample moment</small></div></header>
    <img className="fc-ig-moment-photo" src={moment.image} alt={moment.text} loading="lazy" />
    <p>{moment.text}</p>
  </article>;
}

/** Instagram-style profile grid: three-across photo tiles with a grid / list switch. Sample photos only, never uploads. */
export function ProfileGallery({ person, moments, own }: { person: Person; moments: FanMoment[]; own: boolean }) {
  const [view, setView] = useState<"grid" | "list">("grid");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const posts = PREVIEW_POSTS.filter(post => post.author.handle === person.handle);
  const selected = moments.find(moment => moment.id === selectedId);
  return <section className="fc-ig-gallery" aria-label={`${person.name}'s moments`}>
    <div className="fc-ig-tabs" role="tablist" aria-label="Profile view">
      <button type="button" role="tab" aria-label="Photo grid" aria-selected={view === "grid"} onClick={() => setView("grid")}><Grid3X3 size={18} /></button>
      <button type="button" role="tab" aria-label="Photo list" aria-selected={view === "list"} onClick={() => setView("list")}><Rows3 size={18} /></button>
    </div>
    {view === "grid"
      ? <div className="fc-ig-grid">{moments.map(moment => <button type="button" className="fc-ig-tile" key={moment.id} aria-label={`Open moment: ${moment.text}`} onClick={() => setSelectedId(moment.id)}><img src={moment.image} alt="" loading="lazy" /></button>)}</div>
      : <div className="fc-ig-list">{posts.map(post => <PostCard key={post.id} post={post} />)}{moments.map(moment => <MomentCard key={moment.id} person={person} moment={moment} />)}</div>}
    {!moments.length && <p className="fc-muted">No moments yet.</p>}
    <span className="fc-fixture-label">Sample moments · not published posts</span>
    {own && <Composer />}
    <Dialog open={Boolean(selected)} onOpenChange={open => { if (!open) setSelectedId(null); }}><DialogContent className="fc-app fc-gallery-dialog fc-ig-dialog"><DialogTitle className="sr-only">{person.name}’s moment</DialogTitle><DialogDescription className="sr-only">Sample moment photo</DialogDescription>{selected && <MomentCard person={person} moment={selected} />}</DialogContent></Dialog>
  </section>;
}
