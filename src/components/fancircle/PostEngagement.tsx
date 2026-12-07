import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { Bookmark, Heart, MessageCircle, Send, X } from "lucide-react";
import { useFanCirclePreview } from "./PreviewContext";
import { compactCount, sampleComments, sampleEngagement } from "@/lib/fancircle/sampleEngagement";
import { addComment, engagementState, MAX_COMMENT_LENGTH, subscribeEngagement, toggleLike, toggleSave } from "@/lib/fancircle/postEngagement";

export type PostTarget = { id: string; title: string; sharePath: string };

const useEngagement = () => useSyncExternalStore(subscribeEngagement, engagementState, engagementState);
/** The phone screen the element sits in, so sheets and the full-screen viewer stay inside the phone frame. */
export const phoneScreenOf = (el: Element | null): Element => el?.closest(".fc-app") ?? document.body;

async function sharePost(target: PostTarget, notify: (text: string) => void) {
  const url = new URL(target.sharePath, window.location.origin).href;
  try {
    if (typeof navigator.share === "function") { await navigator.share({ title: target.title, url }); return; }
    await navigator.clipboard.writeText(url);
    notify("Link copied. Paste it anywhere to share.");
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return;
    notify("Sharing isn't available in this browser.");
  }
}

/** Like, comment, share and save for a feed post. `reel` stacks them down the side of the full-screen viewer. */
export function PostActions({ target, reel = false }: { target: PostTarget; reel?: boolean }) {
  const p = useFanCirclePreview();
  const s = useEngagement();
  const root = useRef<HTMLDivElement>(null);
  const [host, setHost] = useState<Element | null>(null);
  const liked = Boolean(s.liked[target.id]); const saved = Boolean(s.saved[target.id]);
  const mine = s.comments[target.id]?.length ?? 0;
  // Sample totals plus this fan's own like, comments and shares.
  const sample = sampleEngagement(target.id);
  const [shared, setShared] = useState(0);
  const likes = compactCount(sample.likes + (liked ? 1 : 0)), comments = compactCount(sample.comments + mine), shares = compactCount(sample.shares + shared);
  return <div ref={root} className={reel ? "fc-reel-actions" : "fc-social-actions fc-post-engage"}>
    <button type="button" aria-pressed={liked} aria-label={`${liked ? "Unlike" : "Like"}, ${likes} likes`} onClick={() => toggleLike(target.id)}><Heart fill={liked ? "currentColor" : "none"} /><span>{likes}</span></button>
    <button type="button" aria-label={`Comments, ${comments}`} onClick={() => setHost(phoneScreenOf(root.current))}><MessageCircle /><span>{comments}</span></button>
    <button type="button" aria-label={`Share, ${shares} shares`} onClick={() => { setShared(1); void sharePost(target, p.setNotice); }}><Send /><span>{shares}</span></button>
    <button type="button" className="fc-social-save" aria-pressed={saved} aria-label={saved ? "Remove from saved" : "Save"} onClick={() => toggleSave(target.id)}><Bookmark fill={saved ? "currentColor" : "none"} />{reel && <span>{saved ? "Saved" : "Save"}</span>}</button>
    {host && createPortal(<CommentsSheet target={target} onClose={() => setHost(null)} />, host)}
  </div>;
}

function CommentsSheet({ target, onClose }: { target: PostTarget; onClose: () => void }) {
  const p = useFanCirclePreview();
  const comments = useEngagement().comments[target.id] ?? [];
  const samples = sampleComments(target.id);
  const total = sampleEngagement(target.id).comments + comments.length;
  const [text, setText] = useState("");
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => { const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }; window.addEventListener("keydown", onKey, true); return () => window.removeEventListener("keydown", onKey, true); }, [onClose]);
  // Opens at the first comment so the fan can read down; only jumps to the end when they post their own.
  const mineBefore = useRef(comments.length);
  useEffect(() => { if (comments.length > mineBefore.current) list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" }); mineBefore.current = comments.length; }, [comments.length]);
  const submit = (e: FormEvent) => { e.preventDefault(); if (addComment(target.id, text)) setText(""); };
  return <div className="fc-comments" role="dialog" aria-modal="true" aria-label="Comments">
    <button type="button" className="fc-comments-backdrop" aria-label="Close comments" onClick={onClose} />
    <section>
      <header><strong>Comments · {compactCount(total)}</strong><button type="button" aria-label="Close comments" onClick={onClose}><X size={16} /></button></header>
      <ul ref={list} tabIndex={0} aria-label="Comments list">
        {samples.map(c => <li key={c.id}><span className="fc-comment-initial" aria-hidden="true">{c.name.charAt(0)}</span><div><strong>{c.name}</strong><p>{c.text}</p></div></li>)}
        {comments.map(c => <li key={c.id}><img src={p.profile.avatar} alt="" /><div><strong>{p.profile.name}</strong><p>{c.text}</p></div></li>)}
      </ul>
      <form onSubmit={submit}>
        <img src={p.profile.avatar} alt="" />
        <input aria-label="Add a comment" placeholder="Add a comment…" value={text} maxLength={MAX_COMMENT_LENGTH} onChange={e => setText(e.target.value)} />
        <button type="submit" disabled={!text.trim()}>Post</button>
      </form>
      <small>Sample comments and counts · your own comments stay on this device until accounts are connected</small>
    </section>
  </div>;
}
