/** Distance and speed needed for the upward join gesture; downward travel never opens the next step.
 * The lens travels its whole path over 260px so it stays under the finger. */
export function joinSwipeProgress(startY: number, currentY: number) {
  return Math.max(0, Math.min(1, (startY - currentY) / 260));
}

export function joinSwipeCommits(distance: number, velocity: number) {
  return distance >= 64 || (distance >= 24 && velocity >= 0.45);
}

/** The join dome on the circle page that is open, if any, so Join buttons on that page can play its swipe. */
let stage: { id: string; play: () => void } | null = null;
export function registerJoinStage(id: string, play: () => void) {
  const mine = { id, play };
  stage = mine;
  return () => { if (stage === mine) stage = null; };
}
/** Plays the open page's join swipe for this circle; false when that circle's page is not the one open. */
export function playJoinStage(id: string) {
  if (stage?.id !== id) return false;
  stage.play();
  return true;
}
