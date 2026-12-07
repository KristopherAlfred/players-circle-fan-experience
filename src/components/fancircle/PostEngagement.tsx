import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { Bookmark, Heart, MessageCircle, Send, X } from "lucide-react";
import { useFanCirclePreview } from "./PreviewContext";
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
  const count = s.comments[target.id]?.length ?? 0;
  return <div ref={root} className={reel ? "fc-reel-actions" : "fc-social-actions fc-post-engage"}>
    <button type="button" aria-pressed={liked} aria-label={liked ? "Unlike" : "Like"} onClick={() => toggleLike(target.id)}><Heart fill={liked ? "currentColor" : "none"} /><span>{liked ? "Liked" : "Like"}</span></button>
    <button type="button" aria-label={count ? `Comments, ${count} from you` : "Comment"} onClick={() => setHost(phoneScreenOf(root.current))}><MessageCircle /><span>{count ? count : "Comment"}</span></button>
    <button type="button" aria-label="Share" onClick={() => void sharePost(target, p.setNotice)}><Send /><span>Share</span></button>
    <button type="button" className="fc-social-save" aria-pressed={saved} aria-label={saved ? "Remove from saved" : "Save"} onClick={() => toggleSave(target.id)}><Bookmark fill={saved ? "currentColor" : "none"} />{reel && <span>{saved ? "Saved" : "Save"}</span>}</button>
    {host && createPortal(<CommentsSheet target={target} onClose={() => setHost(null)} />, host)}
  </div>;
}

function CommentsSheet({ target, onClose }: { target: PostTarget; onClose: () => void }) {
  const p = useFanCirclePreview();
  const comments = useEngagement().comments[target.id] ?? [];
  const [text, setText] = useState("");
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => { const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }; window.addEventListener("keydown", onKey, true); return () => window.removeEventListener("keydown", onKey, true); }, [onClose]);
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [comments.length]);
  const submit = (e: FormEvent) => { e.preventDefault(); if (addComment(target.id, text)) setText(""); };
  return <div className="fc-comments" role="dialog" aria-modal="true" aria-label="Comments">
    <button type="button" className="fc-comments-backdrop" aria-label="Close comments" onClick={onClose} />
    <section>
      <header><strong>Comments</strong><button type="button" aria-label="Close comments" onClick={onClose}><X size={16} /></button></header>
      {comments.length
        ? <ul ref={list}>{comments.map(c => <li key={c.id}><img src={p.profile.avatar} alt="" /><div><strong>{p.profile.name}</strong><p>{c.text}</p></div></li>)}</ul>
        : <p className="fc-comments-empty">No comments yet. Start the conversation.</p>}
      <form onSubmit={submit}>
        <img src={p.profile.avatar} alt="" />
        <input aria-label="Add a comment" placeholder="Add a comment…" value={text} maxLength={MAX_COMMENT_LENGTH} onChange={e => setText(e.target.value)} />
        <button type="submit" disabled={!text.trim()}>Post</button>
      </form>
      <small>Preview · your comments stay on this device until accounts are connected</small>
    </section>
  </div>;
}
