import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";
import type { DiscoveryEvent } from "@/lib/fancircle/eventDiscovery";
import { ReferenceEventCard } from "./ReferenceEventCard";

/** Continuously sliding event rail; pausable, and still for reduced-motion visitors. */
export function EventMarquee({ events, direction = "left", label }: { events: DiscoveryEvent[]; direction?: "left" | "right"; label: string }) {
  const [playing, setPlaying] = useState(false);
  useEffect(() => { setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  return <div className="fc-marquee" aria-label={label}>
    <div className="fc-marquee-head fc-rail-heading"><h2>{label}</h2><button type="button" onClick={() => setPlaying(p => !p)} aria-label={playing ? `Pause ${label}` : `Play ${label}`}>{playing ? <Pause size={12} /> : <Play size={12} />}</button></div>
    <div className="fc-marquee-window">
      <div className={`fc-marquee-track fc-marquee-${direction}${playing ? "" : " is-paused"}`} style={{ ["--fc-marquee-duration" as string]: `${events.length * 5}s` }}>
        {[...events, ...events].map((event, index) => <div className="fc-marquee-item" key={`${event.id}-${index}`} aria-hidden={index >= events.length ? true : undefined}><ReferenceEventCard event={event} /></div>)}
      </div>
    </div>
  </div>;
}
