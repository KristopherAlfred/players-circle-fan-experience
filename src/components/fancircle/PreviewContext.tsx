import { createContext, useContext, useState, type ReactNode } from "react";
import { PREVIEW_BOOKING, PREVIEW_FAN } from "@/lib/fancircle/previewFixtures";
import type { MembershipState, PreviewBooking } from "@/lib/fancircle/contracts";
import type { TeamCommunity } from "@/lib/fancircle/teamContent";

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
  const toggle = (values: string[], id: string) => values.includes(id) ? values.filter(v => v !== id) : [...values, id];
  return { followed, followedTeams, joined, profile, setProfile, watchPartyCity, setWatchPartyCity, booking, setBooking, membership, setMembership, notice, setNotice, createdCircles, setCreatedCircles,
    toggleTeamFollow: (id: string) => setFollowedTeams(v => toggle(v, id)),
    toggleFollow: (id: string) => setFollowed(v => toggle(v, id)), toggleJoin: (id: string) => setJoined(v => toggle(v, id)) };
}
const PreviewContext = createContext<ReturnType<typeof usePreviewState> | null>(null);
export function FanCirclePreviewProvider({ children }: { children: ReactNode }) { const value = usePreviewState(); return <PreviewContext.Provider value={value}>{children}</PreviewContext.Provider>; }
export function useFanCirclePreview() { const value = useContext(PreviewContext); if (!value) throw new Error("FanCircle preview provider missing"); return value; }