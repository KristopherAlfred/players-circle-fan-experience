import { useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Bell, CalendarDays, Check, CheckCircle2, ChevronRight, Info, MapPin, Monitor, MoreHorizontal, ShieldCheck, Sparkles, Star, X, Crown, Utensils, Users, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { acceptsRsvp, bookingTransition } from "@/lib/fancircle/contracts";
import { PREVIEW_BOOKING, PREVIEW_CIRCLES } from "@/lib/fancircle/previewFixtures";
import { useFanCirclePreview } from "./PreviewContext";
import { EmptyState, ShareButton } from "./SocialControls";
import fanCircleLogo from "@/assets/fancircle/fancircle-logo.png.asset.json";
import sportsBar from "@/assets/fancircle/sports-bar.png.asset.json";
import { illustrativeCapacity } from "@/lib/fancircle/referencePreview";
import { anyWatchPartyById } from "@/lib/fancircle/teamMedia";
import { watchPartyDiscoveryEvent } from "@/lib/fancircle/eventDiscovery";
import { PreviewEventPass } from "./PreviewEventPass";
import { PartyOffer } from "./Deals";

const labels = { draft: "Draft", pending_venue: "Pending manager approval", changes_proposed: "New terms proposed", venue_confirmed: "Venue confirmation preview", published: "Published preview", cancelled: "Cancelled preview", declined: "Declined preview" };
function BookingFacts() { const { booking: b } = useFanCirclePreview(); return <dl className="fc-booking-facts"><div><dt>Game</dt><dd>{b.game}</dd></div><div><dt>Venue / room</dt><dd>{b.venue} / {b.room}</dd></div><div><dt>Requested allocation</dt><dd>{b.seats || "Not specified"} {b.seats > 0 && "sample seats"}</dd></div><div><dt>Sound</dt><dd>{b.sound}</dd></div><div><dt>Minimum spend</dt><dd>{b.minimum}</dd></div><div><dt>Deposit</dt><dd>{b.deposit}</dd></div><div><dt>Terms</dt><dd>Version {b.termsVersion} · {b.acceptedVersion === b.termsVersion ? "accepted in preview" : "acceptance pending"}</dd></div></dl>; }
function initialHostStep(status: typeof PREVIEW_BOOKING.status) {
  if (status === "venue_confirmed" || status === "published") return 3;
  if (status === "pending_venue") return 2;
  return 0;
}

export function WatchPartyOrganizerPage() {
  const p = useFanCirclePreview();
  const b = p.booking;
  const [accepted, setAccepted] = useState(false);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [community, setCommunity] = useState(PREVIEW_CIRCLES[0]?.name ?? "");
  const [step, setStep] = useState(() => initialHostStep(b.status));
  const [highestStep, setHighestStep] = useState(() => initialHostStep(b.status));
  const workflowRef = useRef<HTMLElement>(null);
  const editable = b.status === "draft" || b.status === "changes_proposed";
  const steps = [
    { icon: CalendarDays, title: "Game" },
    { icon: Utensils, title: "Venue" },
    { icon: ShieldCheck, title: "Review" },
    { icon: Users, title: "Publish" },
  ];
  const gameReady = Boolean(date && time && community && b.game.trim());
  const venueReady = Boolean(b.venue.trim() && b.room.trim() && b.seats > 0);
  const canRequest = editable && gameReady && venueReady && accepted;

  const scrollToWorkflow = () => {
    const workflow = workflowRef.current;
    if (!workflow) return;
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
    const headerOffset = window.matchMedia("(max-width: 760px)").matches ? 76 : 100;
    const scroller = workflow.closest<HTMLElement>(".fc-layout");
    if (scroller && scroller.scrollHeight > scroller.clientHeight) {
      const top = workflow.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - headerOffset;
      scroller.scrollTo({ top, behavior });
      return;
    }
    window.scrollTo({ top: window.scrollY + workflow.getBoundingClientRect().top - headerOffset, behavior });
  };
  const goToStep = (next: number) => {
    setStep(next);
    setHighestStep(current => Math.max(current, next));
    window.requestAnimationFrame(scrollToWorkflow);
  };
  const resetPreview = () => {
    p.setBooking(PREVIEW_BOOKING);
    setAccepted(false);
    setDate("");
    setTime("");
    setCommunity(PREVIEW_CIRCLES[0]?.name ?? "");
    setStep(0);
    setHighestStep(0);
    p.setNotice("Host preview reset. No booking or event record was changed.");
  };

  return <div className="fc-host-page">
    <section className="fc-host-cover">
      <img src={sportsBar.url} alt="Illustrative sports-bar interior" />
      <div className="fc-host-cover-content">
        <span className="fc-host-kicker"><Sparkles size={13} />HOST STUDIO · PREVIEW</span>
        <h1>Host a Watch Party</h1>
        <p>Turn game day into a shared moment. Plan the details, preview venue approval, then invite your circle.</p>
      </div>
    </section>

    <section className="fc-host-intro">
      <div className="fc-host-membership"><Crown /><div><h2>Made for your community</h2><p>One guided flow from game selection to publication.</p><small>Host membership is a separate concept. No subscription is active.</small></div></div>
      <Button className="fc-host-link" onClick={scrollToWorkflow}>{b.status === "draft" ? "Start building" : "Continue hosting"}<ArrowRight size={17} /></Button>
      <p className="fc-host-demo"><Info size={13} />Interactive preview only. No restaurant is contacted and no real booking is created.</p>
    </section>

    <section className="fc-host-workflow" id="fc-host-form" ref={workflowRef}>
      <div className="fc-host-workflow-heading"><div><p className="fc-eyebrow">EVENT BUILDER</p><h2>Plan your game day</h2></div><span className={`fc-host-status fc-host-status-${b.status}`}>{labels[b.status]}</span></div>
      <div className="fc-host-stepper" aria-label="Hosting progress">
        {steps.map((item, index) => <button type="button" key={item.title} className={`${step === index ? "fc-current" : ""} ${index < step ? "fc-complete" : ""}`} aria-current={step === index ? "step" : undefined} disabled={index > highestStep || (index === 3 && b.status !== "venue_confirmed" && b.status !== "published")} onClick={() => goToStep(index)}><span>{index < step ? <Check size={15} /> : <item.icon size={16} />}</span><small>{item.title}</small></button>)}
      </div>

      <form className="fc-host-form" onSubmit={event => {
        event.preventDefault();
        if (!canRequest) return;
        p.setBooking(bookingTransition(b, "request"));
        p.setNotice("Preview request is pending manager approval. No restaurant was contacted.");
      }}>
        <div className="fc-host-step-panel" key={`${step}-${b.status}`}>
          {step === 0 && <>
            <div className="fc-host-step-heading"><span><CalendarDays /></span><div><p>STEP 1 OF 4</p><h3>Game day details</h3><small>Choose the moment your community is coming together for.</small></div></div>
            {(b.status === "cancelled" || b.status === "declined") && <div className="fc-host-inline-state"><Info /><p>This request is {b.status === "cancelled" ? "cancelled" : "declined"} in the preview. Reset to begin again.</p></div>}
            <label>Hosting community<select disabled={!editable} value={community} onChange={event => setCommunity(event.target.value)}>{PREVIEW_CIRCLES.map(circle => <option key={circle.id} value={circle.name}>{circle.name}</option>)}</select></label>
            <label>Team / game<input required disabled={!editable} value={b.game} onChange={event => p.setBooking({ ...b, game: event.target.value })} placeholder="e.g. Cowboys game" /></label>
            <div className="fc-host-form-grid"><label>Event date<input type="date" required disabled={!editable} value={date} onChange={event => setDate(event.target.value)} /></label><label>Event time<input type="time" required disabled={!editable} value={time} onChange={event => setTime(event.target.value)} /></label></div>
            <div className="fc-host-panel-actions"><span /><Button type="button" disabled={!gameReady || !editable} onClick={() => goToStep(1)}>Choose a venue<ArrowRight size={16} /></Button></div>
          </>}

          {step === 1 && <>
            <div className="fc-host-step-heading"><span><Utensils /></span><div><p>STEP 2 OF 4</p><h3>Shape the experience</h3><small>Request a room and the atmosphere your fans want.</small></div></div>
            <label>Search or choose venue<input required disabled={!editable} value={b.venue} onChange={event => p.setBooking({ ...b, venue: event.target.value })} placeholder="Restaurant or sports bar" /></label>
            <label>Room or area<input required disabled={!editable} value={b.room} onChange={event => p.setBooking({ ...b, room: event.target.value })} placeholder="e.g. Private game-day room" /></label>
            <div className="fc-host-form-grid"><label>Requested seats<input required disabled={!editable} type="number" min="1" value={b.seats || ""} onChange={event => p.setBooking({ ...b, seats: Number(event.target.value) })} placeholder="0" /></label><label>Sound preference<select disabled={!editable} value={b.sound} onChange={event => p.setBooking({ ...b, sound: event.target.value })}><option>To be agreed</option><option>Game audio requested</option><option>Shared room audio</option></select></label></div>
            <p className="fc-host-field-note"><ShieldCheck size={14} />Capacity, spend and deposit remain subject to venue confirmation.</p>
            <div className="fc-host-panel-actions"><Button type="button" variant="ghost" disabled={!editable} onClick={() => goToStep(0)}><ArrowLeft size={16} />Back</Button><Button type="button" disabled={!venueReady || !editable} onClick={() => goToStep(2)}>Review request<ArrowRight size={16} /></Button></div>
          </>}

          {step === 2 && <>
            <div className="fc-host-step-heading"><span><ShieldCheck /></span><div><p>STEP 3 OF 4</p><h3>{b.status === "pending_venue" ? "Manager review" : "Review your request"}</h3><small>{b.status === "pending_venue" ? "Your preview request is waiting at the approval gate." : "Check every detail before sending the preview request."}</small></div></div>
            {b.status === "pending_venue" ? <div className="fc-host-state"><span><ShieldCheck /></span><h3>Request sent for review</h3><p>Open the restaurant preview to confirm the room or propose revised sample terms. Nothing has been sent to a real venue.</p><Button asChild><Link to="/restaurant-preview">Open approval preview<ArrowRight size={16} /></Link></Button></div> : <>
              <div className="fc-host-review-schedule"><div><CalendarDays /><span><small>DATE & TIME</small><strong>{date} · {time}</strong></span></div><div><Users /><span><small>HOSTING COMMUNITY</small><strong>{community}</strong></span></div></div>
              <BookingFacts />
              <label className="fc-checkbox"><input type="checkbox" checked={accepted} onChange={event => setAccepted(event.target.checked)} />I have reviewed the sample terms, version {b.termsVersion}.</label>
              <p className="fc-host-field-note"><Info size={14} />The restaurant must confirm capacity, minimum spend and deposit before publication.</p>
              <div className="fc-host-panel-actions"><Button type="button" variant="ghost" disabled={!editable} onClick={() => goToStep(1)}><ArrowLeft size={16} />Back</Button><Button type="submit" disabled={!canRequest}>Request room · preview<ArrowRight size={16} /></Button></div>
            </>}
          </>}

          {step === 3 && (b.status === "published" ? <div className="fc-host-state fc-host-state-success"><span><CheckCircle2 /></span><p className="fc-eyebrow">PUBLISHED PREVIEW</p><h3>Your watch party is ready</h3><p>The preview now uses the confirmed venue terms. Open the event to preview sharing and RSVP.</p><Button asChild><Link to="/watch-parties/$id" params={{ id: b.eventId }}>View event preview<ArrowRight size={16} /></Link></Button></div> : <div className="fc-host-state fc-host-state-success"><span><CheckCircle2 /></span><p className="fc-eyebrow">VENUE CONFIRMED</p><h3>Ready for the final step</h3><p>The room is confirmed in this preview. Publish to unlock the event’s RSVP presentation.</p><Button type="button" onClick={() => { p.setBooking(bookingTransition(b, "publish")); p.setNotice("Published in the design preview only. No real event or RSVP was created."); }}>Publish event · preview<Users size={16} /></Button></div>)}
        </div>
      </form>

      <div className="fc-host-secondary-actions">
        {b.status !== "draft" && <Button variant="outline" asChild><Link to="/restaurant-preview"><ShieldCheck size={15} />Restaurant approval preview</Link></Button>}
        <Button variant="ghost" asChild><Link to="/watch-parties/$id" params={{ id: b.eventId }}>Event preview<ArrowRight size={14} /></Link></Button>
        <Button variant="ghost" onClick={resetPreview}>Reset preview</Button>
      </div>
    </section>
  </div>;
}
export function WatchPartyPage({ id }: { id: string }) {
  const p = useFanCirclePreview();
  const b = p.booking;
  const rsvp = Object.prototype.hasOwnProperty.call(p.eventRsvps, id) ? p.eventRsvps[id] : "none";
  const [passRequested, setPassRequested] = useState(false);
  const [notified, setNotified] = useState(false);
  const [added, setAdded] = useState(false);
  const [following, setFollowing] = useState(false);
  const party = anyWatchPartyById(id);
  if (!party) return <EmptyState title="Watch party unavailable" text="No connected public event was found." />;
  const teamEvent = watchPartyDiscoveryEvent(party);
  const base = party.canonical ? illustrativeCapacity(rsvp === "going") : { reserved: party.reserved, rsvps: party.rsvps, available: party.reserved - party.rsvps };
  const capacity = base;
  const venueAccepted = party.canonical && acceptsRsvp(b);
  const canRsvp = party.canonical ? venueAccepted : true;
  const shareTitle = party.title;
  const sharePath = `/watch-parties/${party.id}`;
  const [firstWord, ...rest] = party.title.split(" ");
  return <article className="fc-watch-detail">
    <div className="fc-watch-hero">
      <img className="fc-watch-background" src={party.image} alt={`Fans at the ${party.title}`} />
      <div className="fc-watch-topbar">
        <Button variant="ghost" size="icon" asChild><Link to="/feed" aria-label="Back to Feed"><ArrowLeft /></Link></Button>
        <img src={fanCircleLogo.url} alt="FanCircle" />
        <div><ShareButton title={shareTitle} path={sharePath} /><Button variant="ghost" size="icon" aria-label="More event options" onClick={() => p.setNotice("More event actions await the company backend connection.")}><MoreHorizontal /></Button></div>
      </div>
      <img className="fc-watch-team-logo" src={party.logo} alt={party.team} />
      {party.withLogo && <img className="fc-watch-team-logo is-second" src={party.withLogo} alt={party.withTeam ?? ""} />}
      <div className="fc-watch-hero-copy">
        <span className="fc-public-badge"><Monitor size={13} />WATCH PARTY</span>
        <h1>{firstWord}<br />{rest.join(" ")}</h1>
        <div className="fc-watch-event-meta"><span><MapPin size={15} />{party.city}</span><span><CalendarDays size={15} />Game date &amp; time pending</span></div>
        <p><Users size={15} />Hosted by {party.host}</p>
      </div>
    </div>
    <section className="fc-watch-detail-body">
      <img className="fc-watch-ambient" src={party.image} alt="" aria-hidden="true" />
      <div className="fc-capacity-card">
        <div className="fc-capacity-preview">{[{ title: "Reserved Seats", value: capacity.reserved }, { title: "RSVPs", value: capacity.rsvps }, { title: "Spots Left", value: capacity.available }].map(item => <div key={item.title}><strong>{item.value}</strong><small>{item.title}</small></div>)}</div>
        <div className="fc-capacity-dots" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <span key={i} className={i < Math.round(24 * Math.min(1, capacity.reserved > 0 ? capacity.rsvps / capacity.reserved : 0)) ? "is-on" : undefined} />)}</div>
      </div>
      <p className="fc-watch-demo"><Info size={12} />Illustrative demo only. Not a live RSVP or confirmed booking.</p>
      <Link to="/watch-parties/new" className="fc-watch-booking">
        <CalendarDays size={26} /><div><strong>{venueAccepted ? "Booking Confirmed" : party.canonical ? "Booking Pending" : "Team Event Preview"}</strong><p>{venueAccepted ? "Venue confirmed and published in this design preview." : party.canonical ? "Venue not yet confirmed. We’re finalizing the venue and details for this watch party." : "Unofficial sample hosted around this team. Registration is session-only and no venue is booked."}</p></div><ChevronRight size={20} />
      </Link>
      <div className="fc-watch-detail-grid">
        <div><Volume2 size={22} /><strong>Game Audio</strong><small>{party.canonical ? b.sound : party.sound}</small></div>
        <div><Utensils size={22} /><strong>Venue Terms</strong><small>{party.canonical && b.acceptedVersion === b.termsVersion ? `Version ${b.termsVersion} accepted` : "To be finalized"}</small></div>
        <div><ShieldCheck size={22} /><strong>Venue Status</strong><small className={party.canonical && b.venueConfirmed ? "" : "fc-watch-pending"}>{party.canonical && b.venueConfirmed ? "Confirmed in preview" : "Approval Pending"}</small></div>
      </div>
      <div className="fc-watch-primary-actions">
        <Button className="fc-watch-notify" aria-pressed={notified} onClick={() => { setNotified(!notified); p.setNotice(notified ? "Confirmation notification preview turned off." : "Confirmation notification selected for this preview only. No subscription was created."); }}><Bell size={19} />{notified ? "Notification Selected · Preview" : "Notify Me When Confirmed"}</Button>
        <Button className="fc-watch-rsvp" disabled={!canRsvp || rsvp === "going"} onClick={() => { setPassRequested(true); p.setEventRsvp(id, "going"); }}><Check size={18} />{rsvp === "going" ? "You’re going · Preview" : canRsvp ? "RSVP · Preview" : "RSVP (Available after confirmation)"}</Button>
        {rsvp === "going" && <><div className="fc-rsvp-confirmation" role="status"><ShieldCheck size={21} /><div><strong>Your game-day plan is saved</strong><small>Session-only preview · find it in My Events</small></div></div><PreviewEventPass event={teamEvent} initiallyOpen={passRequested} /></>}
        {!party.canonical && <PartyOffer party={party} going={rsvp === "going"} />}
        {(canRsvp || rsvp !== "none") && <div className="fc-watch-rsvp-tools"><Button variant="ghost" disabled={!canRsvp} onClick={() => { p.setEventRsvp(id, "waitlist"); p.setNotice("Waitlist design state only. No queue position was reserved."); }}>{rsvp === "waitlist" ? "Waitlist preview selected" : "Waitlist · preview"}</Button>{rsvp !== "none" && <Button variant="ghost" onClick={() => p.setEventRsvp(id, "none")}><X size={14} />Cancel attendance preview</Button>}</div>}
        {rsvp !== "none" && <Button variant="outline" asChild className="fc-watch-my-events"><Link to="/my-events"><CalendarDays size={16} />View in My Events<ArrowRight size={15} /></Link></Button>}
      </div>
      <div className="fc-watch-event-actions">
        <ShareButton title={shareTitle} path={sharePath} label="Share Event" />
        <Button variant="ghost" aria-pressed={added} onClick={() => { setAdded(!added); p.setNotice(added ? "Event removed from the circle preview." : "Event added to a circle for this preview only. Nothing was published."); }}><Users size={23} />{added ? "Added to Circle" : "Add to Circle"}</Button>
        <Button variant="ghost" aria-pressed={following} onClick={() => { setFollowing(!following); p.setNotice(following ? "Event follow preview removed." : "Event followed for this preview only. No account change was saved."); }}><Star size={23} fill={following ? "currentColor" : "none"} />{following ? "Following Event" : "Follow Event"}</Button>
      </div>
    </section>
  </article>;
}
export function RestaurantPreviewPage() { const p = useFanCirclePreview(); const b = p.booking; const [minimum, setMinimum] = useState(b.minimum); const [deposit, setDeposit] = useState(b.deposit); const revised = minimum !== b.minimum || deposit !== b.deposit; return <><div className="fc-page-heading"><div><p className="fc-eyebrow">ROLE-SPECIFIC DESIGN PREVIEW</p><h1>Restaurant approvals</h1></div><ShieldCheck /></div><section className="fc-section"><p className="fc-muted">Sample request only. This screen has no manager authorization or live restaurant data.</p><h2>Cowboys fan watch party</h2><div className="fc-booking-status"><strong>{labels[b.status]}</strong></div><BookingFacts /><div className="fc-form"><label>Proposed minimum spend<input disabled={b.status !== "pending_venue"} value={minimum} onChange={e => setMinimum(e.target.value)} /></label><label>Proposed deposit<input disabled={b.status !== "pending_venue"} value={deposit} onChange={e => setDeposit(e.target.value)} /></label></div><div className="fc-actions"><Button disabled={revised || b.status !== "pending_venue" || b.acceptedVersion !== b.termsVersion} onClick={() => { p.setBooking(bookingTransition(b, "confirm")); p.setNotice("Sample confirmation only. No room is booked. Organizer publication is still required."); }}>Confirm room · preview</Button><Button variant="outline" disabled={b.status !== "pending_venue"} onClick={() => { p.setBooking(bookingTransition({ ...b, minimum, deposit }, "counteroffer")); p.setNotice("New sample terms version created. Organizer must accept and resubmit."); }}>Propose revised terms</Button><Button variant="outline" disabled={b.status !== "pending_venue"} onClick={() => p.setBooking(bookingTransition(b, "decline"))}>Decline preview</Button><Button variant="ghost" disabled={["draft", "cancelled", "declined"].includes(b.status)} onClick={() => { p.setBooking(bookingTransition(b, "cancel")); p.setNotice("Preview booking cancelled. RSVP is now closed."); }}>Cancel booking preview</Button></div><Button variant="outline" asChild><Link to="/watch-parties/new">Return to organizer<ArrowRight /></Link></Button></section></>; }