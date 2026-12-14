import { useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "@tanstack/react-router";
import { Check, Heart, ImagePlus, MessageCircle, Send, Share2, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PREVIEW_FAN, PREVIEW_CIRCLES, PREVIEW_POSTS } from "@/lib/fancircle/previewFixtures";
import { useFanCirclePreview } from "./PreviewContext";
import { useShareSheet } from "./ShareSheet";
import { CircleJoinExperience } from "./CircleJoinExperience";

export function Avatar({ src = PREVIEW_FAN.avatar, large = false }: { src?: string; large?: boolean }) { return <img className={large ? "fc-avatar fc-avatar-large" : "fc-avatar"} src={src} alt="Sample fan portrait" />; }
export function ShareButton({ title, path, label }: { title: string; path: string; label?: string }) {
  const share = useShareSheet(title, path);
  return <><Button variant="ghost" size={label ? "default" : "icon"} title={label || "Share"} aria-label={label || `Share ${title}`} onClick={e => share.open(e.currentTarget)}><Share2 />{label}</Button>{share.sheet}</>;
}
export function InviteControls({ title, path }: { title: string; path: string }) { const { setNotice } = useFanCirclePreview(); return <div className="fc-actions"><ShareButton title={title} path={path} label="Invite friends" /><Button variant="outline" onClick={async () => { try { await navigator.clipboard.writeText(new URL(path, window.location.origin).href); setNotice("Invitation link copied. Preview only."); } catch { setNotice("Copy unavailable in this browser."); } }}><Share2 />Copy invitation link</Button></div>; }
export function FollowButton({ id }: { id: string }) { const p = useFanCirclePreview(); const following = p.followed.includes(id); return <Button variant={following ? "outline" : "default"} onClick={() => p.toggleFollow(id)}>{following && <Check />}{following ? "Following" : "Follow"}</Button>; }
export function JoinButton({ id, short = false }: { id: string; short?: boolean }) {
  const p = useFanCirclePreview();
  const [host, setHost] = useState<Element | null>(null);
  const joined = p.joined.includes(id);
  const leave = () => { p.toggleJoin(id); p.setNotice("Left the circle in this session preview. No account or community record was changed."); };
  return <>
    <Button variant={joined ? "outline" : "default"} aria-label={joined ? "Joined" : short ? "Join community" : "Join circle"} aria-pressed={joined} onClick={event => { if (joined) leave(); else setHost(event.currentTarget.closest(".fc-app") ?? document.body); }}>{joined && <Check />}{joined ? "Joined" : short ? "Join" : "Join circle"}</Button>
    {host && createPortal(<CircleJoinExperience id={id} onClose={() => setHost(null)} onJoin={() => { p.toggleJoin(id); p.setNotice("Joined the circle in this session preview. Open it for posts, events and chat."); setHost(null); }} />, host)}
  </>;
}

export function Composer({ circleId }: { circleId?: string }) {
  const [text, setText] = useState(""); const [photo, setPhoto] = useState<string | null>(null); const [posted, setPosted] = useState<{ text: string; image: string | null }[]>([]);
  const { setNotice } = useFanCirclePreview();
  return <><form className="fc-composer" onSubmit={e => { e.preventDefault(); if (!text.trim() && !photo) return; setPosted(v => [{ text, image: photo }, ...v]); setText(""); setPhoto(null); setNotice("Preview post added for this session only. Nothing was published."); }}><div className="fc-composer-line"><Avatar /><textarea aria-label="Write a post" placeholder={circleId ? "Share with your circle…" : "What’s your game-day take?"} value={text} onChange={e => setText(e.target.value)} /></div>{photo && <div className="fc-attached"><img src={photo} alt="Selected photo preview" /><Button variant="ghost" size="icon" aria-label="Remove photo" onClick={() => setPhoto(null)}><X /></Button></div>}<div className="fc-composer-footer"><label className="fc-photo-input"><ImagePlus size={18} />Photo<input type="file" accept="image/*" onChange={e => { const file = e.target.files?.[0]; if (!file) return; if (file.size > 10 * 1024 * 1024) { setNotice("Please choose a photo smaller than 10 MB."); return; } const reader = new FileReader(); reader.onload = () => typeof reader.result === "string" && setPhoto(reader.result); reader.readAsDataURL(file); }} /></label><Button size="sm" type="submit" disabled={!text.trim() && !photo}><Send />Post</Button></div></form>{posted.map((post, i) => <article className="fc-post" key={i}><div className="fc-person"><Avatar /><div><strong>You</strong><small>Session preview · not published</small></div></div><p>{post.text}</p>{post.image && <img className="fc-post-photo" src={post.image} alt="Session-only photo post" />}</article>)}</>;
}
export function PostCard({ post }: { post: typeof PREVIEW_POSTS[number] }) {
  const [liked, setLiked] = useState(false); const [commentsOpen, setCommentsOpen] = useState(false); const [comment, setComment] = useState(""); const [comments, setComments] = useState<string[]>([]);
  const circle = PREVIEW_CIRCLES.find(c => c.id === post.circleId);
  return <article className="fc-post"><div className="fc-post-header"><Link to="/profiles/$handle" params={{ handle: post.author.handle }} className="fc-person"><Avatar src={post.author.avatar} /><div><strong>{post.author.name}</strong><small>@{post.author.handle} · Sample post</small></div></Link><FollowButton id={post.author.id} /></div><p>{post.text}</p><img className="fc-post-photo" src={post.image} alt="Fans and game-day atmosphere" /><div className="fc-post-actions"><Button variant="ghost" aria-label={liked ? "Unlike post" : "Like post"} aria-pressed={liked} className={liked ? "fc-active" : ""} onClick={() => setLiked(!liked)}><Heart fill={liked ? "currentColor" : "none"} />{liked ? "Liked" : "Like"}</Button><Button variant="ghost" onClick={() => setCommentsOpen(!commentsOpen)}><MessageCircle />Comment</Button><ShareButton title={post.author.name + "’s post"} path="/" /></div>{commentsOpen && <div className="fc-comments">{comments.map((c, i) => <p key={i}><strong>You · preview</strong> {c}</p>)}<form onSubmit={e => { e.preventDefault(); if (comment.trim()) { setComments(v => [...v, comment]); setComment(""); } }}><input aria-label="Write a comment" placeholder="Write a comment…" value={comment} onChange={e => setComment(e.target.value)} /><Button size="icon" type="submit" aria-label="Add preview comment" disabled={!comment.trim()}><Send /></Button></form></div>}{circle && <Link className="fc-circle-reference" to="/circles/$id" params={{ id: circle.id }}><Users size={18} /><span>{circle.name}</span><span aria-hidden="true">›</span></Link>}</article>;
}
export function EmptyState({ title, text }: { title: string; text: string }) { return <div className="fc-empty"><Users /><h3>{title}</h3><p>{text}</p></div>; }