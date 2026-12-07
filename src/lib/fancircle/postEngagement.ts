// Session-only likes, saves and comments for feed posts. Nothing is stored or sent anywhere until the company backend is connected,
// so this holds only this fan's own reactions; the totals shown beside them are labelled samples from sampleEngagement.ts (owner request).
export type PostComment = { id: string; text: string };
type State = { liked: Record<string, true>; saved: Record<string, true>; comments: Record<string, PostComment[]> };

export const MAX_COMMENT_LENGTH = 300;
let state: State = { liked: {}, saved: {}, comments: {} };
const listeners = new Set<() => void>();
const emit = (next: State) => { state = next; listeners.forEach(fn => fn()); };
const toggle = (map: Record<string, true>, id: string) => { const next = { ...map }; if (next[id]) delete next[id]; else next[id] = true; return next; };

export const subscribeEngagement = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const engagementState = () => state;
export const toggleLike = (id: string) => emit({ ...state, liked: toggle(state.liked, id) });
export const toggleSave = (id: string) => emit({ ...state, saved: toggle(state.saved, id) });
/** Adds this fan's comment; blank comments are ignored and long ones are cut to MAX_COMMENT_LENGTH. Returns whether it was added. */
export function addComment(id: string, raw: string): boolean {
  const text = raw.trim().slice(0, MAX_COMMENT_LENGTH);
  if (!text) return false;
  const list = state.comments[id] ?? [];
  emit({ ...state, comments: { ...state.comments, [id]: [...list, { id: `${id}-${list.length + 1}`, text }] } });
  return true;
}
export const resetEngagement = () => emit({ liked: {}, saved: {}, comments: {} });
