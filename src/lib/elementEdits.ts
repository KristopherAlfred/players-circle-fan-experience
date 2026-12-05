/**
 * Element-level edits for fan-app screens. Any element the athlete can see on the
 * phone is addressed by its child-index path from the page root
 * (`[data-fan-root]`), and its overrides are applied by a generated stylesheet
 * (layout/style) plus a small DOM applier (text, media source). The same data
 * renders in the studio phone, thumbnails and the public fan app.
 */
export type ElementEdit = {
  text?: string;
  src?: string;
  href?: string;
  hidden?: boolean;
  locked?: boolean;
  dx?: number;
  dy?: number;
  width?: number;
  height?: number;
  scale?: number;
  color?: string;
  background?: string;
  fontSize?: number;
  fontWeight?: number;
  fontFamily?: string;
  textAlign?: "left" | "center" | "right";
  letterSpacing?: number;
  lineHeight?: number;
  opacity?: number;
  radius?: number;
  padding?: number;
  borderColor?: string;
  borderWidth?: number;
  objectX?: number;
  objectY?: number;
  objectFit?: "cover" | "contain";
};

export type AddedElementType = "text" | "heading" | "button" | "image" | "divider" | "spacer";
export type AddedElement = { id: string; type: AddedElementType; text?: string; src?: string; href?: string; x: number; y: number };

export type PageElementEdits = Record<string, ElementEdit>;

export function rootSelector(pageKey: string) {
  return `[data-fan-root="${pageKey.replace(/"/g, "")}"]`;
}

export function pathSelector(path: string) {
  return path
    .split(".")
    .map((i) => ` > :nth-child(${Number(i) + 1})`)
    .join("");
}

export function pathOf(el: Element, root: Element): string | null {
  const parts: number[] = [];
  let node: Element | null = el;
  while (node && node !== root) {
    const parent: Element | null = node.parentElement;
    if (!parent) return null;
    parts.unshift(Array.prototype.indexOf.call(parent.children, node));
    node = parent;
  }
  return node === root ? parts.join(".") : null;
}

export function elementAt(root: Element, path: string): HTMLElement | null {
  if (!path) return root as HTMLElement;
  try {
    return root.querySelector<HTMLElement>(`:scope${pathSelector(path)}`);
  } catch {
    return null;
  }
}

const imp = (prop: string, value: string) => `${prop}:${value} !important;`;

export function editDeclarations(e: ElementEdit) {
  let css = "";
  if (e.hidden) css += imp("display", "none");
  if (e.dx || e.dy) css += imp("translate", `${e.dx ?? 0}px ${e.dy ?? 0}px`);
  if (e.scale && e.scale !== 1) css += imp("scale", String(e.scale));
  if (e.width) css += imp("width", `${e.width}px`) + imp("max-width", "none");
  if (e.height) css += imp("height", `${e.height}px`);
  if (e.color) css += imp("color", e.color);
  if (e.background) css += imp("background", e.background);
  if (e.fontSize) css += imp("font-size", `${e.fontSize}px`);
  if (e.fontWeight) css += imp("font-weight", String(e.fontWeight));
  if (e.fontFamily) css += imp("font-family", e.fontFamily);
  if (e.textAlign) css += imp("text-align", e.textAlign);
  if (e.letterSpacing !== undefined) css += imp("letter-spacing", `${e.letterSpacing}px`);
  if (e.lineHeight) css += imp("line-height", String(e.lineHeight));
  if (e.opacity !== undefined) css += imp("opacity", String(e.opacity));
  if (e.radius !== undefined) css += imp("border-radius", `${e.radius}px`);
  if (e.padding !== undefined) css += imp("padding", `${e.padding}px`);
  if (e.borderWidth) css += imp("border", `${e.borderWidth}px solid ${e.borderColor || "currentColor"}`);
  if (e.objectX !== undefined || e.objectY !== undefined) css += imp("object-position", `${e.objectX ?? 50}% ${e.objectY ?? 50}%`);
  if (e.objectFit) css += imp("object-fit", e.objectFit);
  return css;
}

export function buildEditsCss(pageKey: string, edits: PageElementEdits | undefined) {
  if (!edits) return "";
  const root = rootSelector(pageKey);
  return Object.entries(edits)
    .map(([path, e]) => {
      const decl = editDeclarations(e);
      return decl ? `${root}${pathSelector(path)}{${decl}}` : "";
    })
    .join("\n");
}

/** First non-empty direct text node — the only text we rewrite, so icons stay intact. */
export function primaryTextNode(el: Element): Text | null {
  for (const node of Array.from(el.childNodes)) {
    if (node.nodeType === Node.TEXT_NODE && node.nodeValue?.trim()) return node as Text;
  }
  return null;
}

export function isTextElement(el: Element) {
  return Boolean(primaryTextNode(el));
}

export function describeElement(el: Element) {
  const tag = el.tagName.toLowerCase();
  if (tag === "img") return "Image";
  if (tag === "video") return "Video";
  if (tag === "svg" || el.closest("svg")) return "Icon";
  if (tag === "button" || tag === "a") return el.textContent?.trim() ? `Button “${el.textContent.trim().slice(0, 18)}”` : "Button";
  if (/^h[1-6]$/.test(tag)) return `Heading “${(el.textContent ?? "").trim().slice(0, 18)}”`;
  if (isTextElement(el)) return `Text “${(primaryTextNode(el)?.nodeValue ?? "").trim().slice(0, 18)}”`;
  if (tag === "nav") return "Navigation";
  if (tag === "header") return "Header";
  if (tag === "section") return "Section";
  return "Container";
}
