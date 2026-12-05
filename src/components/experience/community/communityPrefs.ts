import { useCallback, useEffect, useState } from "react";

/**
 * Local-only community choices: RSVPs, saved events, group memberships, Circle
 * membership and notification prefs. These live on the fan's device because the
 * community backend (event roster, group rosters, membership records) is not
 * built yet — see the DEMO_NOTICE in playersTvCommunity.ts.
 */
const KEY = "ptv-community-prefs-v1";

export type CommunityPrefs = {
  rsvps: string[];
  saved: string[];
  groups: string[];
  circle: boolean;
  alerts: Record<string, boolean>;
};

const EMPTY: CommunityPrefs = { rsvps: [], saved: [], groups: ["football-fans", "creators", "baylor"], circle: false, alerts: { popups: true, appearances: false, drops: true, events: true } };

function read(): CommunityPrefs {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<CommunityPrefs>;
    return { ...EMPTY, ...parsed, alerts: { ...EMPTY.alerts, ...(parsed.alerts ?? {}) } };
  } catch {
    return EMPTY;
  }
}

function write(next: CommunityPrefs) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* private mode / quota: choices simply won't persist */
  }
}

export function useCommunityPrefs() {
  const [prefs, setPrefs] = useState<CommunityPrefs>(EMPTY);
  const [ready, setReady] = useState(false);

  // localStorage only exists in the browser, and the fan app is server-rendered.
  useEffect(() => {
    setPrefs(read());
    setReady(true);
  }, []);

  const update = useCallback((patch: (current: CommunityPrefs) => CommunityPrefs) => {
    setPrefs(current => {
      const next = patch(current);
      write(next);
      return next;
    });
  }, []);

  const toggleIn = (list: "rsvps" | "saved" | "groups", id: string) =>
    update(current => ({ ...current, [list]: current[list].includes(id) ? current[list].filter(v => v !== id) : [...current[list], id] }));

  return {
    prefs,
    ready,
    isRsvped: (id: string) => prefs.rsvps.includes(id),
    isSaved: (id: string) => prefs.saved.includes(id),
    isMember: (id: string) => prefs.groups.includes(id),
    toggleRsvp: (id: string) => toggleIn("rsvps", id),
    toggleSaved: (id: string) => toggleIn("saved", id),
    toggleGroup: (id: string) => toggleIn("groups", id),
    joinCircle: () => update(current => ({ ...current, circle: true })),
    leaveCircle: () => update(current => ({ ...current, circle: false })),
    setAlert: (id: string, on: boolean) => update(current => ({ ...current, alerts: { ...current.alerts, [id]: on } })),
  };
}
