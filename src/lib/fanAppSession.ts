import { useCallback, useEffect, useState } from "react";

/**
 * Fan-side "signed in" state for fan apps whose join flow is a local unlock
 * (PlayersTV, DameTime, Sloane…). It is deliberately separate from the
 * dashboard/athlete session in Supabase: signing out of a fan app must never
 * log someone out of the studio or another fan app they have open.
 */
const KEY_PREFIX = "playersos-fan-session";
export const FAN_SESSION_EVENT = "fan-app-session-change";

export type FanAppSession = { joinedAt: string; provider?: string };

/** The fan app currently open, e.g. "athlete-fan-a" for /fan-app/athlete-fan-a. */
function currentSlug(): string {
  try {
    const match = window.location.pathname.match(/\/fan-app\/([^/?#]+)/);
    return match?.[1] ?? "preview";
  } catch {
    return "preview";
  }
}

const storageKey = (slug: string) => `${KEY_PREFIX}:${slug}`;

export function readFanAppSession(slug = currentSlug()): FanAppSession | null {
  try {
    const raw = window.localStorage.getItem(storageKey(slug));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FanAppSession> | null;
    return parsed && typeof parsed.joinedAt === "string" ? { joinedAt: parsed.joinedAt, provider: parsed.provider } : null;
  } catch {
    return null;
  }
}

export function saveFanAppSession(session: FanAppSession, slug = currentSlug()): void {
  try {
    window.localStorage.setItem(storageKey(slug), JSON.stringify(session));
  } catch {
    /* storage unavailable (private mode) — the fan still sees the joined screens */
  }
  window.dispatchEvent(new Event(FAN_SESSION_EVENT));
}

export function clearFanAppSession(slug = currentSlug()): void {
  try {
    window.localStorage.removeItem(storageKey(slug));
  } catch {
    /* nothing to clear */
  }
  window.dispatchEvent(new Event(FAN_SESSION_EVENT));
}

export function useFanAppSession() {
  const [session, setSession] = useState<FanAppSession | null>(null);
  const refresh = useCallback(() => setSession(readFanAppSession()), []);

  useEffect(() => {
    refresh();
    const handle = () => refresh();
    window.addEventListener(FAN_SESSION_EVENT, handle);
    window.addEventListener("storage", handle);
    return () => {
      window.removeEventListener(FAN_SESSION_EVENT, handle);
      window.removeEventListener("storage", handle);
    };
  }, [refresh]);

  const join = useCallback((provider?: string) => {
    if (!readFanAppSession()) saveFanAppSession({ joinedAt: new Date().toISOString(), provider });
  }, []);

  const signOut = useCallback(() => clearFanAppSession(), []);

  return { session, joined: Boolean(session), join, signOut, refresh };
}
