import { useSyncExternalStore } from "react";

// One sound setting for every feed and full-screen video, as on the website: turning it on for one turns it on for all. Kept in memory only, so the app always opens silent.
let on = false;
const listeners = new Set<() => void>();

export const soundOn = () => on;
export function setSound(next: boolean) {
  if (next === on) return;
  on = next;
  listeners.forEach((fn) => fn());
}
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
/** Whether videos play with sound, shared by every video in the app. */
export const useSound = () => useSyncExternalStore(subscribe, soundOn, () => false);
