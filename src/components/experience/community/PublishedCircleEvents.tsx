import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { orderedEvents } from "@/lib/circleEvents/eventPresentation";
import { eventRows } from "@/lib/circleEvents/eventRows";
import { supabase } from "@/integrations/supabase/client";
import { BACKEND_CONNECTED } from "@/lib/backend/connection";
import { CircleEventCard } from "@/components/circleEvents/CircleEventCard";
import { COMMUNITY_MEDIA as M } from "@/lib/playersTvCommunity";

/** Design previews of the previous sponsored cards. Not real events: no RSVP, removed once the company backend is connected. */
const PREVIEW_CARDS = [
  { title: "Travis Kelce Meet & Greet", city: "Austin, TX", venue: "Moody Center", capacity: 400, starts_at: "2027-01-24T19:00:00", hero_image_url: M.kelcePortrait, page: { sponsors: [{ name: "State Farm" }] } },
  { title: "Kyrie Irving Shoe Giveaway Experience", city: "Dallas, TX", venue: null, capacity: null, starts_at: "2027-01-10T18:00:00", hero_image_url: M.kyrieHoodie, page: { sponsors: [{ name: "DICK'S Sporting Goods" }] } },
  { title: "Damian Lillard 3-Point Contest", city: "Frisco, TX", venue: null, capacity: null, starts_at: "2026-12-20T18:00:00", hero_image_url: M.dameRed, page: { sponsors: [{ name: "DICK'S Sporting Goods" }] } },
  { title: "Baylor Watch Party", city: "Waco, TX", venue: null, capacity: null, starts_at: "2026-11-29T18:00:00", hero_image_url: M.fans, page: { sponsors: [{ name: "Dr Pepper" }] } },
  { title: "Sloane Stephens Tennis Clinic", city: "Houston, TX", venue: null, capacity: null, starts_at: "2026-12-06T10:00:00", hero_image_url: M.sloaneCourt, page: { sponsors: [{ name: "Wilson" }] } },
];

/** Real published events in the Players Circle Events tab: distinct Featured / Live / Upcoming swipe rails. */
export function PublishedCircleEvents({ onOpenEvent, sponsoredOnly = false }: { onOpenEvent: (id: string) => void; sponsoredOnly?: boolean }) {
  const q = useQuery({ queryKey: ["circle-published"], staleTime: 60_000, queryFn: async () =>
    (await supabase.from("circle_events").select("id, title, city, venue, capacity, status, starts_at, hero_image_url, page, athletes(full_name)").eq("status", "published").order("starts_at", { ascending: true, nullsFirst: false }).limit(24)).data ?? [] });
  if (!BACKEND_CONNECTED) return (
    <section className="ptv-section" aria-label="Featured partnerships" data-testid="sponsored-events-pending">
      <h3 className="ptv-section-title">{sponsoredOnly ? "Sponsored events" : "Featured partnerships"}</h3>
      <div className="ce-circle-rail">
        {PREVIEW_CARDS.map(ev => (
          <div key={ev.title} className="relative" aria-label={`${ev.title} (design preview)`}>
            <CircleEventCard ev={ev} />
            <span className="absolute left-3 top-3 z-10 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">Design preview</span>
          </div>
        ))}
      </div>
    </section>
  );
  if (!q.data?.length) return null;
  const r = eventRows(q.data);
  const rows: [string, typeof q.data][] = sponsoredOnly ? [["Sponsored events", orderedEvents(r.featured)]] : [["Featured partnerships", orderedEvents(r.featured)], ["Live now", r.live], ["Upcoming events", r.upcoming]];
  return <>{rows.filter(([, evs]) => evs.length).map(([title, evs]) => (
    <section className="ptv-section" aria-label={title} key={title}>
      <h3 className="ptv-section-title">{title}</h3>
      <div className="ce-circle-rail">
        {evs.map(ev => <Button variant="ghost" className="ce-event-open" key={ev.id} onClick={() => onOpenEvent(ev.id)} aria-label={`Open ${ev.title}`}><CircleEventCard ev={ev} /></Button>)}
      </div>
    </section>))}</>;
}
