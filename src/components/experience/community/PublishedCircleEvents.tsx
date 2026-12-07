import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { orderedEvents } from "@/lib/circleEvents/eventPresentation";
import { eventRows } from "@/lib/circleEvents/eventRows";
import { supabase } from "@/integrations/supabase/client";
import { BACKEND_CONNECTED } from "@/lib/backend/connection";
import { CircleEventCard } from "@/components/circleEvents/CircleEventCard";
import { SPONSORED_EVENT_PREVIEWS } from "@/lib/circleEvents/sponsoredEventPreviews";

/** Real published events in the Players Circle Events tab: distinct Featured / Live / Upcoming swipe rails. */
export function PublishedCircleEvents({ onOpenEvent, sponsoredOnly = false }: { onOpenEvent: (id: string) => void; sponsoredOnly?: boolean }) {
  const q = useQuery({ queryKey: ["circle-published"], staleTime: 60_000, queryFn: async () =>
    (await supabase.from("circle_events").select("id, title, city, venue, capacity, status, starts_at, hero_image_url, page, athletes(full_name)").eq("status", "published").order("starts_at", { ascending: true, nullsFirst: false }).limit(24)).data ?? [] });
  if (!BACKEND_CONNECTED) {
    const title = sponsoredOnly ? "Sponsored events" : "Featured partnerships";
    return (
      <section className="ptv-section" aria-label={title} data-testid="sponsored-events-preview">
        <h3 className="ptv-section-title">{title}</h3>
        <div className="ce-circle-rail">
          {SPONSORED_EVENT_PREVIEWS.map(ev => (
            <Button variant="ghost" className="ce-event-open" key={ev.id} onClick={() => onOpenEvent(ev.id)} aria-label={`Open ${ev.title}`}>
              <CircleEventCard ev={ev} />
            </Button>
          ))}
        </div>
      </section>
    );
  }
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
