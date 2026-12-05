import { createContext, useCallback, useContext, useEffect, useRef, type ReactNode } from "react";

/**
 * Editable template content. Dedicated fan-app renderers (Dame, Sloane) read every
 * text, image, link and visibility flag through `useEditable()`, which returns the
 * athlete's saved override (experience.content[key]) or the template default.
 * In the studio, a collector records every field the visible screen uses so the
 * side panel can list them — no second copy of the screen exists.
 * `tag(prefix, list)` marks the element on screen so the studio can select it
 * (click), delete it, and drag it to reorder within its list.
 */
export type EditableKind = "text" | "longtext" | "image" | "link" | "toggle";
export type EditableField = { key: string; kind: EditableKind; defaultValue: string };

const ValuesCtx = createContext<Record<string, string>>({});
const RegistryCtx = createContext<((field: EditableField) => void) | null>(null);

export const ORDER_SUFFIX = ".__order";

export function EditableValuesProvider({ values, children }: { values?: Record<string, string>; children: ReactNode }) {
  return <ValuesCtx.Provider value={values ?? {}}>{children}</ValuesCtx.Provider>;
}

export function EditableFieldCollector({ onFields, children }: { onFields: (fields: EditableField[]) => void; children: ReactNode }) {
  const map = useRef(new Map<string, EditableField>());
  const signature = useRef("");
  const timer = useRef<number | null>(null);
  const cb = useRef(onFields);
  cb.current = onFields;
  const flush = useCallback(() => {
    timer.current = null;
    const list = [...map.current.values()];
    const sig = list.map((f) => f.key + "\u0000" + f.defaultValue).join("\u0001");
    if (sig === signature.current) return;
    signature.current = sig;
    cb.current(list);
  }, []);
  const register = useCallback((field: EditableField) => {
    const prev = map.current.get(field.key);
    if (prev && prev.defaultValue === field.defaultValue && prev.kind === field.kind) return;
    map.current.set(field.key, field);
    if (timer.current === null && typeof window !== "undefined") timer.current = window.setTimeout(flush, 0);
  }, [flush]);
  useEffect(() => () => { if (timer.current !== null) window.clearTimeout(timer.current); }, []);
  return <RegistryCtx.Provider value={register}>{children}</RegistryCtx.Provider>;
}

export function useEditable() {
  const values = useContext(ValuesCtx);
  const register = useContext(RegistryCtx);
  const editing = Boolean(register);
  const get = (key: string, kind: EditableKind, defaultValue: string) => {
    register?.({ key, kind, defaultValue });
    const value = values[key];
    return value === undefined ? defaultValue : value;
  };
  return {
    t: (key: string, d: string) => get(key, "text", d),
    long: (key: string, d: string) => get(key, "longtext", d),
    img: (key: string, d: string) => get(key, "image", d),
    link: (key: string, d: string) => get(key, "link", d),
    show: (key: string) => get(key, "toggle", "1") !== "0",
    /** Marks an on-screen element as selectable (and draggable inside `list`) in the studio. */
    tag: (prefix: string, list?: string) =>
      editing
        ? ({ "data-edit-group": prefix, ...(list ? { "data-edit-list": list, draggable: true } : {}) } as Record<string, unknown>)
        : {},
    /** Applies the athlete's saved order (list of item prefixes) to a list. */
    order: <T,>(list: string, items: T[], prefixOf: (item: T, index: number) => string): T[] => {
      const saved = values[list + ORDER_SUFFIX];
      if (!saved) return items;
      const ids = saved.split(",");
      const withId = items.map((item, i) => ({ item, id: prefixOf(item, i), i }));
      const rank = (id: string, i: number) => { const r = ids.indexOf(id); return r === -1 ? ids.length + i : r; };
      return withId.sort((a, b) => rank(a.id, a.i) - rank(b.id, b.i)).map((x) => x.item);
    },
  };
}

const humanize = (part: string) =>
  part.replace(/([a-z])([A-Z0-9])/g, "$1 $2").replace(/[-_]/g, " ").replace(/^\w/, (c) => c.toUpperCase());

/** "dame.home.slide1.title" → group "Home · Slide 1", label "Title" (template prefix dropped). */
export function describeField(key: string) {
  const parts = key.split(".").slice(1);
  const label = humanize(parts.pop() ?? key);
  const group = parts.length ? parts.map(humanize).join(" · ") : "General";
  return { group, label };
}

export function fieldPrefix(key: string) {
  return key.split(".").slice(0, -1).join(".");
}
