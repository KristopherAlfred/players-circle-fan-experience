import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, CalendarCheck, Clock3, Compass, Info, TicketCheck, UtensilsCrossed, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DISCOVERY_EVENTS, formatEventDate, watchPartyDiscoveryEvent } from "@/lib/fancircle/eventDiscovery";
import { anyWatchPartyById } from "@/lib/fancircle/teamMedia";
import { PreviewEventPass } from "./PreviewEventPass";
import { useFanCirclePreview } from "./PreviewContext";
import { ReferenceEventCard } from "./ReferenceEventCard";
import { EmptyState } from "./SocialControls";
import { ReservationCard } from "./ReservationCard";

export function MyEventsPage() {
  const p = useFanCirclePreview();
  const [tab, setTab] = useState<"reservations" | "going" | "waitlist">(() => p.reservations.length ? "reservations" : "going");
  const plans = Object.entries(p.eventRsvps).flatMap(([eventId, status]) => {
    const party = anyWatchPartyById(eventId);
    const event = DISCOVERY_EVENTS.find(item => item.id === eventId) ?? (party ? watchPartyDiscoveryEvent(party) : undefined);
    return event && status === tab ? [{ event, status }] : [];
  });
  const goingCount = Object.values(p.eventRsvps).filter(status => status === "going").length;
  const waitlistCount = Object.values(p.eventRsvps).filter(status => status === "waitlist").length;

  return <section className="fc-my-events-page">
    <div className="fc-my-events-hero">
      <div className="fc-my-events-hero-icon"><CalendarCheck /></div>
      <p className="fc-eyebrow">YOUR GAME-DAY PLANS</p>
      <h1>My Events</h1>
      <p>Everything you’re going to or waiting for, in one place.</p>
      <div className="fc-my-events-summary is-three"><span><strong>{p.reservations.length}</strong>Reservations</span><span><strong>{goingCount}</strong>Going previews</span><span><strong>{waitlistCount}</strong>Waitlist previews</span></div>
    </div>
    <p className="fc-my-events-notice"><Info size={13} />Session-only preview plans. No registration or ticket has been created, and no restaurant has been contacted.</p>
    <div className="fc-my-events-tabs is-three" role="tablist" aria-label="My event plans">
      <Button variant="ghost" role="tab" aria-selected={tab === "reservations"} className={tab === "reservations" ? "fc-active" : ""} onClick={() => setTab("reservations")}><UtensilsCrossed size={16} />Booked<span>{p.reservations.length}</span></Button>
      <Button variant="ghost" role="tab" aria-selected={tab === "going"} className={tab === "going" ? "fc-active" : ""} onClick={() => setTab("going")}><TicketCheck size={16} />Going<span>{goingCount}</span></Button>
      <Button variant="ghost" role="tab" aria-selected={tab === "waitlist"} className={tab === "waitlist" ? "fc-active" : ""} onClick={() => setTab("waitlist")}><Clock3 size={16} />Waitlist<span>{waitlistCount}</span></Button>
    </div>
    <div className="fc-my-events-list" key={tab} role="tabpanel" aria-label={tab === "reservations" ? "Your reservations" : tab === "going" ? "Going events" : "Waitlisted events"}>
      {tab === "reservations" && p.reservations.map(r => <ReservationCard key={r.id} reservation={r} manage />)}
      {tab === "reservations" && !p.reservations.length && <EmptyState title="No reservations yet" text="Book a table or host a watch party and it will appear here, on your calendar and on Home." />}
      {plans.map(({ event }) => <article className="fc-my-event-item" key={event.id}>
        <div className="fc-my-event-status"><span>{tab === "going" ? <TicketCheck size={13} /> : <Clock3 size={13} />}{tab === "going" ? "GOING · PREVIEW" : "WAITLIST · PREVIEW"}</span><small>{formatEventDate(event.date)}</small></div>
        <ReferenceEventCard event={event} />
        {tab === "going" && <PreviewEventPass event={event} />}
        <Button variant="ghost" className="fc-my-event-cancel" onClick={() => { p.setEventRsvp(event.id, "none"); p.setNotice("Event plan removed from this preview session. No real RSVP was changed."); }}><X size={13} />Remove preview plan</Button>
      </article>)}
      {tab !== "reservations" && !plans.length && <EmptyState title={tab === "going" ? "No upcoming plans yet" : "Your waitlist is clear"} text={tab === "going" ? "Events you RSVP to in the preview will appear here for this session." : "Events you join a waitlist for in the preview will appear here."} />}
    </div>
    {tab === "reservations" && !p.reservations.length && <Button asChild className="fc-my-events-discover"><Link to="/watch-parties/new" search={{}}><UtensilsCrossed size={17} />Book a table or host<ArrowUpRight size={15} /></Link></Button>}
    {tab !== "reservations" && !plans.length && <Button asChild className="fc-my-events-discover"><Link to="/discover"><Compass size={17} />Discover events<ArrowUpRight size={15} /></Link></Button>}
    <Link to="/profile" className="fc-my-events-history"><CalendarCheck size={17} /><span><strong>Past-event memories</strong><small>Find your attended-event collection on your profile</small></span><ArrowUpRight size={15} /></Link>
  </section>;
}
