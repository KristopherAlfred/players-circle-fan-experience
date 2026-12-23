import { useCallback, useEffect, useState } from "react";
import { onOpenInterests, saveInterests, useFanInterests } from "@/lib/fancircle/fanInterests";
import { nearestCity, useFanLocation } from "@/lib/fancircle/fanLocation";
import { DISCOVERY_CITIES } from "@/lib/fancircle/eventDiscovery";
import { companion, setPrefs } from "@/lib/fancircle/ai/companion";
import { useFanCirclePreview } from "./PreviewContext";
import { Onboarding, type Choices } from "./onboarding/Onboarding";

const MET = "fancircle-setup-seen";
/** Decides when the setup shows: right after the logo intro on a first visit, and again from Profile. Answers stay on this device and only shape what is shown. */
export function FanWelcome({ ready, onOpen }: { ready: boolean; onOpen?: (open: boolean) => void }) {
  const saved = useFanInterests(), p = useFanCirclePreview();
  const [again, setAgain] = useState(false);
  const { setWatchPartyCity } = p;
  useEffect(() => onOpenInterests(() => setAgain(true)), []);
  // A returning fan's city leads Home again without asking.
  const savedCity = saved?.city ?? "";
  useEffect(() => { if (savedCity) setWatchPartyCity(savedCity); }, [savedCity, setWatchPartyCity]);
  // With location on, Home shows the fan's own area when FanCircle has events there.
  const location = useFanLocation();
  const nearby = location ? nearestCity(location)?.name ?? "" : "";
  useEffect(() => { if (nearby && DISCOVERY_CITIES.includes(nearby)) setWatchPartyCity(nearby); }, [nearby, setWatchPartyCity]);
  // Fans who answered the earlier questions still get the new setup once, with their answers filled in.
  const [met, setMet] = useState(true);
  useEffect(() => { try { setMet(localStorage.getItem(MET) === "yes"); } catch { /* Private mode: treated as already seen. */ } }, []);
  const first = saved !== null && (!saved.done || !met), open = ready && (first || again);
  // The app underneath can't be reached while the setup is up.
  useEffect(() => { onOpen?.(open); const app = document.querySelector(".fc-device-screen > .fc-app"); app?.toggleAttribute("inert", open); return () => { app?.removeAttribute("inert"); }; }, [open, onOpen]);
  const { setPicks } = p;
  const keep = useCallback((c: Choices) => {
    setPicks(c.teams, c.circles);
    // The first team leads: the companion wears its colors. A team chosen there since stays unless the fan's first pick changed.
    const lead = c.teams[0] ?? null; if (lead && lead !== c.ledBy) setPrefs({ teamId: lead });
  }, [setPicks]);
  if (!open || !saved) return null;
  return <Onboarding first={first} start={{ sports: saved.sports, events: saved.events, teams: p.followedTeams, circles: p.joined, ledBy: p.followedTeams[0] ?? companion().prefs.teamId }} city={p.watchPartyCity} onKeep={keep}
    onDone={c => { saveInterests({ sports: c.sports, events: c.events, city: savedCity, done: true }); setAgain(false); setMet(true); try { localStorage.setItem(MET, "yes"); } catch { /* Shown again next visit. */ } }} />;
}
