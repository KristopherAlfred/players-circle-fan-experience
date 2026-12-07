import { createContext, useContext, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Crown, Gift, Sparkles, Star, Users, Zap, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BACKEND_CONNECTED } from "@/lib/backend/connection";
import { exclusiveEventAccess } from "@/lib/fancircle/contracts";
import { useFanCirclePreview } from "./PreviewContext";
import { COMMUNITY_MEDIA } from "@/lib/playersTvCommunity";

export function ExclusiveBadge({ small = false }: { small?: boolean }) {
  return <span className={`fc-exclusive-badge${small ? " fc-exclusive-badge-sm" : ""}`}><Crown aria-hidden="true" />Players Circle Exclusive</span>;
}

const BENEFITS = [
  { icon: Users, text: "Exclusive athlete meet-and-greets" },
  { icon: Star, text: "VIP experiences" },
  { icon: Sparkles, text: "Athlete-hosted events" },
  { icon: Gift, text: "Giveaways" },
  { icon: Zap, text: "Priority access where offered" },
];

export function UnlockPlayersCircle({ onClose }: { onClose: () => void }) {
  return <div className="fc-unlock" role="dialog" aria-modal="true" aria-labelledby="fc-unlock-title">
    <div className="fc-unlock-card">
      <img className="fc-unlock-athlete" src={COMMUNITY_MEDIA.kyrieHoodie} alt="Kyrie Irving" />
      <Button variant="ghost" size="icon" className="fc-unlock-close" aria-label="Close" onClick={onClose}><X /></Button>
      <div className="fc-unlock-crown"><Crown /></div>
      <h2 id="fc-unlock-title">Unlock Players Circle</h2>
      <p className="fc-unlock-tagline">Get closer to the athletes you love.</p>
      <ul>{BENEFITS.map(b => <li key={b.text}><b.icon aria-hidden="true" />{b.text}</li>)}</ul>
      <Button asChild className="fc-unlock-primary"><Link to="/membership" onClick={onClose}>Explore Membership</Link></Button>
      <Button variant="ghost" className="fc-unlock-secondary" onClick={onClose}>Maybe Later</Button>
      <small>Membership details and pricing coming soon.</small>
    </div>
  </div>;
}

const UnlockCtx = createContext<(id: string) => void>(() => {});
export function useOpenExclusiveEvent() { return useContext(UnlockCtx); }

/** Wraps FanCircle so any exclusive event tap routes to the event or the unlock screen. */
export function ExclusiveAccessProvider({ children }: { children: React.ReactNode }) {
  const p = useFanCirclePreview(); const navigate = useNavigate(); const [open, setOpen] = useState(false);
  const openEvent = (id: string) => {
    if (exclusiveEventAccess(p.membership, null, BACKEND_CONNECTED) === "event") void navigate({ to: "/e/$id", params: { id } });
    else setOpen(true);
  };
  return <UnlockCtx.Provider value={openEvent}>{children}{open && <UnlockPlayersCircle onClose={() => setOpen(false)} />}</UnlockCtx.Provider>;
}

export function ExclusiveEventLink({ id, className, children, label }: { id: string; className?: string; children: React.ReactNode; label?: string }) {
  const open = useOpenExclusiveEvent();
  return <a href={`/e/${id}`} className={className} aria-label={label} onClick={e => { e.preventDefault(); open(id); }}>{children}</a>;
}
