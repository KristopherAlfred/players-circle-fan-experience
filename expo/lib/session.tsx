import AsyncStorage from "@react-native-async-storage/async-storage";
import type { WalletEntry } from "./deals";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";

// What the fan picked, kept on this phone only until FanCircle accounts are connected.
type Picks = { circles: string[]; going: string[]; wallet: WalletEntry[]; liked: string[]; saved: string[] };
type Session = Picks & { toggleCircle: (id: string) => void; toggleGoing: (id: string) => void; toggleLiked: (id: string) => void; toggleSaved: (id: string) => void; setWallet: (change: (wallet: WalletEntry[]) => WalletEntry[]) => void };

const KEY = "fancircle.picks.v1";
const empty: Picks = { circles: [], going: [], wallet: [], liked: [], saved: [] };
const SessionContext = createContext<Session>({ ...empty, toggleCircle: () => {}, toggleGoing: () => {}, toggleLiked: () => {}, toggleSaved: () => {}, setWallet: () => {} });

const flip = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [picks, setPicks] = useState<Picks>(empty);
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((saved) => {
        if (!saved) return;
        const p = JSON.parse(saved) as Partial<Picks>;
        setPicks({ circles: p.circles ?? [], going: p.going ?? [], wallet: p.wallet ?? [], liked: p.liked ?? [], saved: p.saved ?? [] });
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
      toggleLiked: (id) => update((p) => ({ ...p, liked: flip(p.liked, id) })),
      toggleSaved: (id) => update((p) => ({ ...p, saved: flip(p.saved, id) })),
      setWallet: (change) => update((p) => ({ ...p, wallet: change(p.wallet) })),
    }),
    [picks, update],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
export const useSession = () => useContext(SessionContext);
