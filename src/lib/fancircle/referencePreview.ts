/** Illustrative capacity model, never attendance records or venue confirmation. */
export const WATCH_PARTY_EXAMPLE = { reserved: 45, rsvps: 32 } as const;
export function illustrativeCapacity(selected = false) {
  const rsvps = WATCH_PARTY_EXAMPLE.rsvps + (selected ? 1 : 0);
  return { reserved: WATCH_PARTY_EXAMPLE.reserved, rsvps, available: WATCH_PARTY_EXAMPLE.reserved - rsvps };
}