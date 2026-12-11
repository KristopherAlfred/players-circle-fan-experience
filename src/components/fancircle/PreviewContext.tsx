import { createContext, useContext, useState, type ReactNode } from "react";
import { PREVIEW_BOOKING, PREVIEW_FAN } from "@/lib/fancircle/previewFixtures";
import type { MembershipState, PreviewBooking } from "@/lib/fancircle/contracts";
import type { TeamCommunity } from "@/lib/fancircle/teamContent";
import { VERIFIED_CIRCLES_ONLY, circleAccessFor, circleTeams, mainCircleId, setHomeCircle, teamAccessFor, useHomeCircle, type CircleAccess } from "@/lib/fancircle/homeCircle";
import { teamById } from "@/lib/fancircle/teamCatalog";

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
  // Verified-fans-only preview: one circle in total. `home` is that circle's team; `verifying` is the team awaiting the fan's confirmation.
  const home = useHomeCircle();
  const [verifying, setVerifying] = useState<string | null>(null);
  const lockedNotice = () => setNotice(`You’re a verified ${teamById(home ?? "")?.name ?? "team"} fan. Verified fans belong to one circle, so this one is locked.`);
  const circleAccess = (id: string): CircleAccess => VERIFIED_CIRCLES_ONLY ? circleAccessFor(home, id, createdCircles) : "open";
  const teamAccess = (id: string): CircleAccess => VERIFIED_CIRCLES_ONLY ? teamAccessFor(home, id) : "open";
  const toggle = (values: string[], id: string) => values.includes(id) ? values.filter(v => v !== id) : [...values, id];
  const setEventRsvp = (id: string, status: EventRsvpStatus | "none") => setEventRsvps(current => {
    if (status === "none") { const next = { ...current }; delete next[id]; return next; }
    return { ...current, [id]: status };
  });
  if (VERIFIED_CIRCLES_ONLY) return { followed, profile, setProfile, watchPartyCity, setWatchPartyCity, booking, setBooking, membership, setMembership, notice, setNotice, createdCircles, setCreatedCircles, eventRsvps, setEventRsvp,
    home, verifying, circleAccess, teamAccess,
    followedTeams: home ? [home] : [],
    joined: home ? [mainCircleId(home), ...joined.filter(id => circleAccessFor(home, id, createdCircles) === "open")] : [],
    cancelVerify: () => setVerifying(null),
    confirmVerify: () => { if (!verifying) return; setHomeCircle(verifying); setJoined([]); setNotice(`You’re verified in the ${teamById(verifying)?.name ?? "team"} circle. Your feed and events now show this circle only.`); setVerifying(null); },
    leaveCircle: () => { setHomeCircle(null); setJoined([]); setNotice("Your circle was cleared for this preview. Choose a circle to verify again."); },
    toggleTeamFollow: (id: string) => { const access = teamAccessFor(home, id); if (access === "verify") setVerifying(id); else if (access === "locked") lockedNotice(); else setNotice("This is your verified circle. You can change it in your profile settings during this preview."); },
    toggleFollow: (id: string) => setFollowed(v => toggle(v, id)),
    toggleJoin: (id: string) => {
      const access = circleAccessFor(home, id, createdCircles);
      if (access === "verify") { const team = circleTeams(id, createdCircles)[0]; if (team) setVerifying(team); else setNotice("Choose your team circle first. Circles are for verified fans."); }
      else if (access === "locked") lockedNotice();
      else if (access === "home") setNotice("This is your verified circle. You can change it in your profile settings during this preview.");
      else setJoined(v => toggle(v, id));
    } };
  return { home, verifying, circleAccess, teamAccess, cancelVerify: () => setVerifying(null), confirmVerify: () => setVerifying(null), leaveCircle: () => setHomeCircle(null), followed, followedTeams, joined, profile, setProfile, watchPartyCity, setWatchPartyCity, booking, setBooking, membership, setMembership, notice, setNotice, createdCircles, setCreatedCircles, eventRsvps, setEventRsvp,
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