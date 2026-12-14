/** Distance and speed needed for the upward join gesture; downward travel never opens the next step.
 * The lens travels its whole path over 260px so it stays under the finger. */
export function joinSwipeProgress(startY: number, currentY: number) {
  return Math.max(0, Math.min(1, (startY - currentY) / 260));
}

export function joinSwipeCommits(distance: number, velocity: number) {
  return distance >= 64 || (distance >= 24 && velocity >= 0.45);
}
