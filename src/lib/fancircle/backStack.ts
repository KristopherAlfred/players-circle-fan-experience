// Which pages sit behind the current one, so Back returns to the previous page in one tap even after tab changes on the current page added history entries.
export type PageVisit = { path: string; index: number };

/** Records the current location: `index` is its history position and `path` its pathname (tab and filter changes keep the same path). */
export function trackVisit(stack: PageVisit[], path: string, index: number): PageVisit[] {
  const kept = stack.filter(v => v.index <= index);
  const top = kept[kept.length - 1];
  if (top && top.path === path) return kept;
  if (top && top.index === index) return [...kept.slice(0, -1), { path, index }];
  return [...kept, { path, index }];
}

/** History steps (a negative number) that land on the previous page, or null when there is no earlier page to return to. */
export function stepsBack(stack: PageVisit[], index: number): number | null {
  const top = stack[stack.length - 1];
  if (!top || stack.length < 2) return null;
  const steps = top.index - 1 - index;
  return steps < 0 ? steps : null;
}
