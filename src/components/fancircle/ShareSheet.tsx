import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link2, Mail, MoreHorizontal, X } from "lucide-react";
import { siFacebook, siImessage, siInstagram, siReddit, siSnapchat, siTelegram, siThreads, siTiktok, siWhatsapp, siX } from "simple-icons";
import { shareTargets, type ShareTarget, type ShareTargetId } from "@/lib/fancircle/shareTargets";
import { useFanCirclePreview } from "./PreviewContext";

const BRAND: Record<Exclude<ShareTargetId, "email">, { path: string; hex: string }> = {
  messages: siImessage, whatsapp: siWhatsapp, instagram: siInstagram, x: siX, facebook: siFacebook, snapchat: siSnapchat,
  telegram: siTelegram, threads: siThreads, tiktok: siTiktok, reddit: siReddit,
};
const DARK_MARK = new Set(["snapchat"]);
function Mark({ id }: { id: ShareTargetId }) {
  if (id === "email") return <span className="fc-share-mark" style={{ background: "oklch(.5 .02 260)" }}><Mail /></span>;
  const brand = BRAND[id];
  return <span className="fc-share-mark" style={{ background: `#${brand.hex}`, color: DARK_MARK.has(id) ? "#000" : "#fff" }}><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d={brand.path} /></svg></span>;
}

/** The phone screen an element sits in, so the sheet stays inside the phone frame. */
const screenOf = (el: Element | null): Element => el?.closest(".fc-app") ?? document.body;

/** Instagram-style share sheet: a row of apps, plus copy link and the phone's own share menu. */
export function ShareSheet({ title, path, onClose, onShared }: { title: string; path: string; onClose: () => void; onShared?: () => void }) {
  const { setNotice } = useFanCirclePreview();
  const url = new URL(path, window.location.origin).href;
  const canNative = typeof navigator !== "undefined" && typeof navigator.share === "function";
  useEffect(() => { const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }; window.addEventListener("keydown", onKey, true); return () => window.removeEventListener("keydown", onKey, true); }, [onClose]);
  const done = () => { onShared?.(); onClose(); };
  const copy = async (app?: string) => {
    try { await navigator.clipboard.writeText(url); setNotice(app ? `Link copied. Open ${app} and paste it to share.` : "Link copied. Paste it anywhere to share."); done(); }
    catch { setNotice("Copying isn't available in this browser."); }
  };
  const native = async () => {
    try { await navigator.share({ title, url }); done(); }
    catch (error) { if (!(error instanceof DOMException && error.name === "AbortError")) setNotice("Sharing isn't available in this browser."); }
  };
  const tile = (target: ShareTarget): ReactNode => target.href
    ? <a key={target.id} href={target.href} {...(target.newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})} onClick={done}><Mark id={target.id} /><span>{target.label}</span></a>
    : <button key={target.id} type="button" onClick={() => void copy(target.label)}><Mark id={target.id} /><span>{target.label}</span></button>;
  return <div className="fc-comments fc-share" role="dialog" aria-modal="true" aria-label="Share">
    <button type="button" className="fc-comments-backdrop" aria-label="Close share options" onClick={onClose} />
    <section>
      <header><strong>Share</strong><button type="button" aria-label="Close share options" onClick={onClose}><X size={16} /></button></header>
      <p className="fc-share-title">{title}</p>
      <div className="fc-share-apps">{shareTargets(title, url).map(tile)}</div>
      <div className="fc-share-more">
        <button type="button" onClick={() => void copy()}><Link2 />Copy link</button>
        {canNative && <button type="button" onClick={() => void native()}><MoreHorizontal />More apps</button>}
      </div>
    </section>
  </div>;
}

/** Opens the share sheet for one page or post: call `open` from the tapped button and render `sheet` anywhere. */
export function useShareSheet(title: string, path: string, onShared?: () => void) {
  const [host, setHost] = useState<Element | null>(null);
  return {
    open: (from: Element | null) => setHost(screenOf(from)),
    sheet: host ? createPortal(<ShareSheet title={title} path={path} onClose={() => setHost(null)} onShared={onShared} />, host) : null,
  };
}
