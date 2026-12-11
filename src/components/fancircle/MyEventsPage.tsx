import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, CalendarCheck, Clock3, Compass, Info, TicketCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DISCOVERY_EVENTS, formatEventDate, watchPartyDiscoveryEvent } from "@/lib/fancircle/eventDiscovery";
import { anyWatchPartyById } from "@/lib/fancircle/teamMedia";
import { onlyHomeCircle, useHomeCircle } from "@/lib/fancircle/homeCircle";
import { PreviewEventPass } from "./PreviewEventPass";
import { useFanCirclePreview } from "./PreviewContext";
import { ReferenceEventCard } from "./ReferenceEventCard";
import { EmptyState } from "./SocialControls";

export function MyEventsPage() {
  const p = useFanCirclePreview();
  const [tab, setTab] = useState<"going" | "waitlist">("going");
  const home = useHomeCircle();
  // A verified fan's plans list their own circle's events only.
  const all = onlyHomeCircle(home, Object.entries(p.eventRsvps).flatMap(([eventId, status]) => {
    const party = anyWatchPartyById(eventId);
    const event = DISCOVERY_EVENTS.find(item => item.id === eventId) ?? (party ? watchPartyDiscoveryEvent(party) : undefined);
    return event ? [{ id: event.id, event, status }] : [];
  }));
  const plans = all.filter(plan => plan.status === tab);
  const goingCount = all.filter(plan => plan.status === "going").length;
  const waitlistCount = all.filter(plan => plan.status === "waitlist").length;

  return <section className="fc-my-events-page">
    <div className="fc-my-events-hero">
      <div className="fc-my-events-hero-icon"><CalendarCheck /></div>
      <p className="fc-eyebrow">YOUR GAME-DAY PLANS</p>
      <h1>My Events</h1>
      <p>Everything you’re going to or waiting for, in one place.</p>
      <div className="fc-my-events-summary"><span><strong>{goingCount}</strong>Going previews</span><span><strong>{waitlistCount}</strong>Waitlist previews</span></div>
    </div>
    <p className="fc-my-events-notice"><Info size={13} />Session-only preview plans. No registration, ticket or reservation has been created.</p>
    <div className="fc-my-events-tabs" role="tablist" aria-label="My event plans">
      <Button variant="ghost" role="tab" aria-selected={tab === "going"} className={tab === "going" ? "fc-active" : ""} onClick={() => setTab("going")}><TicketCheck size={16} />Going<span>{goingCount}</span></Button>
      <Button variant="ghost" role="tab" aria-selected={tab === "waitlist"} className={tab === "waitlist" ? "fc-active" : ""} onClick={() => setTab("waitlist")}><Clock3 size={16} />Waitlist<span>{waitlistCount}</span></Button>
    </div>
    <div className="fc-my-events-list" key={tab} role="tabpanel" aria-label={tab === "going" ? "Going events" : "Waitlisted events"}>
      {plans.map(({ event }) => <article className="fc-my-event-item" key={event.id}>
        <div className="fc-my-event-status"><span>{tab === "going" ? <TicketCheck size={13} /> : <Clock3 size={13} />}{tab === "going" ? "GOING · PREVIEW" : "WAITLIST · PREVIEW"}</span><small>{formatEventDate(event.date)}</small></div>
        <ReferenceEventCard event={event} />
        {tab === "going" && <PreviewEventPass event={event} />}
        <Button variant="ghost" className="fc-my-event-cancel" onClick={() => { p.setEventRsvp(event.id, "none"); p.setNotice("Event plan removed from this preview session. No real RSVP was changed."); }}><X size={13} />Remove preview plan</Button>
      </article>)}
      {!plans.length && <EmptyState title={tab === "going" ? "No upcoming plans yet" : "Your waitlist is clear"} text={tab === "going" ? "Events you RSVP to in the preview will appear here for this session." : "Events you join a waitlist for in the preview will appear here."} />}
    </div>
    {!plans.length && <Button asChild className="fc-my-events-discover"><Link to="/discover"><Compass size={17} />Discover events<ArrowUpRight size={15} /></Link></Button>}
    <Link to="/profile" className="fc-my-events-history"><CalendarCheck size={17} /><span><strong>Past-event memories</strong><small>Find your attended-event collection on your profile</small></span><ArrowUpRight size={15} /></Link>
  </section>;
}
