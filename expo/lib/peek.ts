import { Children, isValidElement, type ReactNode, useSyncExternalStore } from "react";
import type { ImageSource } from "expo-image";

/** What a press-and-hold shows about the thing under the finger. */
export type Peek = {
  title: string;
  /** A small mark above the title, such as "Sample" or "Demo offer". */
  tag?: string;
  lines?: string[];
  photo?: ImageSource | string | number | null;
  /** The picture is a logo: shown whole on glass instead of filling the top. */
  logo?: boolean;
  /** The label of the button that does what a tap would. */
  action?: string;
  open?: () => void;
};

let current: Peek | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const read = () => current;

export function showPeek(peek: Peek) {
  current = peek;
  emit();
}
export function hidePeek() {
  if (!current) return;
  current = null;
  emit();
}
export const usePeek = () => useSyncExternalStore(subscribe, read, read);

/** The words written inside a button, in order. */
export function wordsIn(node: ReactNode, depth = 0): string[] {
  if (depth > 6 || typeof node === "function") return [];
  const out: string[] = [];
  Children.forEach(node, (child) => {
    if (typeof child === "string" || typeof child === "number") {
      const text = String(child).trim();
      if (text) out.push(text);
    } else if (isValidElement<{ children?: ReactNode }>(child))
      out.push(...wordsIn(child.props.children, depth + 1));
  });
  return out;
}

const ACTION: Record<string, string> = { link: "Open", tab: "Show", button: "Continue" };

/** A preview built from what a button already says about itself: its spoken label, else the words inside it. */
export function peekFrom({
  label,
  hint,
  role,
  words,
}: {
  label?: string;
  hint?: string;
  role?: string;
  words: () => string[];
}): Peek | null {
  const parts = (label ? label.split(/\.\s+/) : words())
    .map((p) => p.replace(/\.$/, "").trim())
    .filter(Boolean);
  if (!parts.length) return null;
  const tagged = parts.length > 1 && parts[0].length <= 24 && /^(sample|demo)/i.test(parts[0]);
  const [title, ...lines] = tagged ? parts.slice(1) : parts;
  if (hint) lines.push(hint);
  return {
    title,
    tag: tagged ? parts[0] : undefined,
    lines,
    action: ACTION[role ?? "button"] ?? "Continue",
  };
}
