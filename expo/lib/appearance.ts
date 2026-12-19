import AsyncStorage from "@react-native-async-storage/async-storage";
import { colorScheme } from "nativewind";
import { useEffect, useState, useSyncExternalStore } from "react";

/** The fan's chosen look. Dark is the look FanCircle opens in; the choice is kept on this phone. */
export type Look = "light" | "dark";
export const DEFAULT_LOOK: Look = "dark";
const KEY = "fancircle.look.v1";

export const parseLook = (saved: string | null | undefined): Look => (saved === "light" || saved === "dark" ? saved : DEFAULT_LOOK);

let look: Look = DEFAULT_LOOK;
const watchers = new Set<() => void>();
const apply = (next: Look) => {
  look = next;
  colorScheme.set(next);
  watchers.forEach((w) => w());
};

export function setLook(next: Look) {
  apply(next);
  AsyncStorage.setItem(KEY, next).catch(() => {});
}
const watch = (w: () => void) => {
  watchers.add(w);
  return () => {
    watchers.delete(w);
  };
};
const read = () => look;
export const useLook = () => useSyncExternalStore(watch, read, read);

let loading: Promise<void> | null = null;
/** True once the saved choice has been read, so the app never opens in the wrong look. */
export function useLookReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    loading ??= AsyncStorage.getItem(KEY)
      .then((saved) => apply(parseLook(saved)))
      .catch(() => apply(DEFAULT_LOOK));
    loading.then(() => setReady(true));
  }, []);
  return ready;
}
