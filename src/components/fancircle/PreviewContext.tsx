import { createContext, useContext, useState, type ReactNode } from "react";
import { PREVIEW_BOOKING, PREVIEW_FAN } from "@/lib/fancircle/previewFixtures";
import type { MembershipState, PreviewBooking } from "@/lib/fancircle/contracts";
import type { TeamCommunity } from "@/lib/fancircle/teamContent";
import { activateOffer, redeemDemo, toggleSaved, type ActivateResult, type Offer, type WalletEntry } from "@/lib/fancircle/offers";
import { removeReservation as dropReservation, saveReservation as keepReservation, type Reservation } from "@/lib/fancircle/reservations";

export type EventRsvpStatus = "going" | "waitlist";

function usePreviewState() {
  const [followed, setFollowed] = useState<string[]>([]);
  const [followedTeams, setFollowedTeams] = useState<string[]>([]);
  const [joined, setJoined] = useState<string[]>([]);
  const [profile, setProfile] = useState(PREVIEW_FAN);
  const [watchPartyCity, setWatchPartyCity] = useState(PREVIEW_FAN.city.split(",")[0] ?? "Chicago");
  const [booking, setBooking] = useState<PreviewBooking>(PREVIEW_BOOKING);
  const [membership, setMembership] = useState<MembershipState>("visitor");
  const [notice, setNotice] = useState("");
  const [createdCircles, setCreatedCircles] = useState<TeamCommunity[]>([]);
  const [eventRsvps, setEventRsvps] = useState<Record<string, EventRsvpStatus>>({});
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [wallet, setWallet] = useState<WalletEntry[]>([]);
  const toggle = (values: string[], id: string) => values.includes(id) ? values.filter(v => v !== id) : [...values, id];
  const setEventRsvp = (id: string, status: EventRsvpStatus | "none") => setEventRsvps(current => {
    if (status === "none") { const next = { ...current }; delete next[id]; return next; }
    return { ...current, [id]: status };
  });
  return { followed, followedTeams, joined, profile, setProfile, watchPartyCity, setWatchPartyCity, booking, setBooking, membership, setMembership, notice, setNotice, createdCircles, setCreatedCircles, eventRsvps, setEventRsvp, reservations, wallet,
    saveDeal: (offer: Offer) => setWallet(list => toggleSaved(list, offer)), redeemDeal: (id: string, today: string) => setWallet(list => redeemDemo(list, id, today)),
    /** Claims a demo coupon in this session only; the result says why a claim was refused. */
    activateDeal: (offer: Offer, today: string, going = true): ActivateResult => { const out = activateOffer(wallet, offer, today, going); setWallet(out.wallet); return out.result; },
    saveReservation: (r: Reservation) => setReservations(list => keepReservation(list, r)), removeReservation: (id: string) => setReservations(list => dropReservation(list, id)),
    toggleTeamFollow: (id: string) => {
      const mainCircleId = `fan-circle-${id}`;
      const following = followedTeams.includes(id);
      setFollowedTeams(current => toggle(current, id));
      setJoined(current => following ? current.filter(circleId => circleId !== mainCircleId) : current.includes(mainCircleId) ? current : [...current, mainCircleId]);
    },
    toggleFollow: (id: string) => setFollowed(v => toggle(v, id)), toggleJoin: (id: string) => setJoined(v => toggle(v, id)) };
}
const PreviewContext = createContext<ReturnType<typeof usePreviewState> | null>(null);
export function FanCirclePreviewProvider({ children }: { children: ReactNode }) { const value = usePreviewState(); return <PreviewContext.Provider value={value}>{children}</PreviewContext.Provider>; }
export function useFanCirclePreview() { const value = useContext(PreviewContext); if (!value) throw new Error("FanCircle preview provider missing"); return value; }