import { useLayoutEffect, useRef, type ReactNode } from "react";

import {
  buildEditsCss,
  elementAt,
  primaryTextNode,
  type AddedElement,
  type PageElementEdits,
} from "@/lib/elementEdits";

/** Free-positioned elements the athlete added to a page (text, buttons, images…). */
function AddedLayer({ items }: { items: AddedElement[] }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-[60]">
      {items.map((item) => {
        const style = { left: item.x, top: item.y } as const;
        const cls = "pointer-events-auto absolute";
        if (item.type === "heading") return <h2 key={item.id} data-added-id={item.id} className={`${cls} text-[28px] font-extrabold leading-tight`} style={{ ...style, color: "inherit" }}>{item.text || "Heading"}</h2>;
        if (item.type === "text") return <p key={item.id} data-added-id={item.id} className={`${cls} max-w-[260px] text-[14px]`} style={style}>{item.text || "Your text"}</p>;
        if (item.type === "button")
          return <a key={item.id} data-added-id={item.id} href={item.href || undefined} target="_blank" rel="noreferrer" className={`${cls} rounded-full border border-current px-5 py-2.5 text-[13px] font-bold uppercase tracking-wide`} style={style}>{item.text || "Button"}</a>;
        if (item.type === "image")
          return item.src ? <img key={item.id} data-added-id={item.id} src={item.src} alt="" className={`${cls} h-[140px] w-[140px] rounded-xl object-cover`} style={style} /> : <div key={item.id} data-added-id={item.id} className={`${cls} grid h-[140px] w-[140px] place-items-center rounded-xl border border-dashed border-current text-[11px] opacity-70`} style={style}>Image</div>;
        if (item.type === "divider") return <hr key={item.id} data-added-id={item.id} className={`${cls} w-[240px] border-current opacity-40`} style={style} />;
        return <div key={item.id} data-added-id={item.id} className={`${cls} h-[40px] w-[240px]`} style={style} />;
      })}
    </div>
  );
}

/**
 * Wraps a rendered fan-app page so element edits (style, position, text, media)
 * and added elements apply identically in the studio and the published app.
 */
export function ElementEditsRoot({
  pageKey,
  edits,
  added,
  children,
}: {
  pageKey: string;
  edits?: PageElementEdits;
  added?: AddedElement[];
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || !edits) return;
    const entries = Object.entries(edits).filter(([, e]) => e.text !== undefined || e.src !== undefined || e.href !== undefined);
    if (!entries.length) return;
    const apply = () => {
      for (const [path, e] of entries) {
        const el = elementAt(root, path);
        if (!el || el.isContentEditable) continue;
        if (e.text !== undefined) {
          const node = primaryTextNode(el);
          if (node && node.nodeValue !== e.text) node.nodeValue = e.text;
        }
        if (e.src !== undefined) {
          if (el instanceof HTMLImageElement && el.getAttribute("src") !== e.src) el.src = e.src;
          if (el instanceof HTMLVideoElement && el.getAttribute("src") !== e.src) el.src = e.src;
        }
        if (e.href !== undefined && el instanceof HTMLAnchorElement && el.getAttribute("href") !== e.href) el.href = e.href;
      }
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["src", "href"] });
    return () => observer.disconnect();
  });

  const css = buildEditsCss(pageKey, edits);
  return (
    <>
      {css ? <style>{css}</style> : null}
      <div ref={ref} data-fan-root={pageKey} className="relative h-full w-full">
        {children}
        {added?.length ? <AddedLayer items={added} /> : null}
      </div>
    </>
  );
}
