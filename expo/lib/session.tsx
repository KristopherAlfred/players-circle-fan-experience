import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";

// What the fan picked, kept on this phone only until FanCircle accounts are connected.
type Picks = { circles: string[]; going: string[] };
type Session = Picks & { toggleCircle: (id: string) => void; toggleGoing: (id: string) => void };

const KEY = "fancircle.picks.v1";
const empty: Picks = { circles: [], going: [] };
const SessionContext = createContext<Session>({ ...empty, toggleCircle: () => {}, toggleGoing: () => {} });

const flip = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [picks, setPicks] = useState<Picks>(empty);
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((saved) => {
        if (!saved) return;
        const p = JSON.parse(saved) as Partial<Picks>;
        setPicks({ circles: p.circles ?? [], going: p.going ?? [] });
      })
      .catch(() => {});
  }, []);
  const update = useCallback((change: (p: Picks) => Picks) => {
    setPicks((p) => {
      const next = change(p);
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);
  const value = useMemo<Session>(
    () => ({
      ...picks,
      toggleCircle: (id) => update((p) => ({ ...p, circles: flip(p.circles, id) })),
      toggleGoing: (id) => update((p) => ({ ...p, going: flip(p.going, id) })),
    }),
    [picks, update],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
export const useSession = () => useContext(SessionContext);
