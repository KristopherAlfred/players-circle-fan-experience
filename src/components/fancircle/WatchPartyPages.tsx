import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Bell, CalendarDays, Check, ChevronRight, Info, MapPin, Monitor, MoreHorizontal, ShieldCheck, Star, X, Crown, Utensils, Users, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { acceptsRsvp, bookingTransition } from "@/lib/fancircle/contracts";
import { PREVIEW_BOOKING, PREVIEW_CIRCLES } from "@/lib/fancircle/previewFixtures";
import { useFanCirclePreview } from "./PreviewContext";
import { EmptyState, ShareButton } from "./SocialControls";
import fanCircleLogo from "@/assets/fancircle/fancircle-logo.png.asset.json";
import sportsBar from "@/assets/fancircle/sports-bar.png.asset.json";
import { illustrativeCapacity } from "@/lib/fancircle/referencePreview";
import { anyWatchPartyById } from "@/lib/fancircle/teamMedia";

const labels = { draft: "Draft", pending_venue: "Pending manager approval", changes_proposed: "New terms proposed", venue_confirmed: "Venue confirmation preview", published: "Published preview", cancelled: "Cancelled preview", declined: "Declined preview" };
function BookingFacts() { const { booking: b } = useFanCirclePreview(); return <dl className="fc-booking-facts"><div><dt>Game</dt><dd>{b.game}</dd></div><div><dt>Venue / room</dt><dd>{b.venue} / {b.room}</dd></div><div><dt>Requested allocation</dt><dd>{b.seats || "Not specified"} {b.seats > 0 && "sample seats"}</dd></div><div><dt>Sound</dt><dd>{b.sound}</dd></div><div><dt>Minimum spend</dt><dd>{b.minimum}</dd></div><div><dt>Deposit</dt><dd>{b.deposit}</dd></div><div><dt>Terms</dt><dd>Version {b.termsVersion} · {b.acceptedVersion === b.termsVersion ? "accepted in preview" : "acceptance pending"}</dd></div></dl>; }
export function WatchPartyOrganizerPage() {
  const p = useFanCirclePreview(); const [accepted, setAccepted] = useState(false); const b = p.booking; const editable = b.status === "draft" || b.status === "changes_proposed";
  return <><section className="fc-host-cover"><img src={sportsBar.url} alt="Illustrative sports-bar interior" /><div><h1>Host a Watch Party</h1><p>Bring your community together at a restaurant or sports bar.</p></div></section><section className="fc-reference-body"><div className="fc-host-steps">{[{ icon: CalendarDays, title: "1. Create Your Event", text: "Choose a game, date and headcount." }, { icon: Utensils, title: "2. Find a Restaurant", text: "Browse venues and request approval." }, { icon: ShieldCheck, title: "3. Get Confirmed", text: "Review the venue, seating and terms." }, { icon: Users, title: "4. Publish & Invite", text: "Bring your circle together." }].map((step, index) => <div className={index === (b.status === "draft" ? 0 : b.status === "pending_venue" ? 1 : b.status === "venue_confirmed" ? 2 : b.status === "published" ? 3 : 0) ? "fc-host-step-current" : ""} key={step.title}><step.icon /><div><strong>{step.title}</strong><small>{step.text}</small></div></div>)}</div><div className="fc-host-membership"><Crown /><div><h2>FanCircle Host Membership</h2><p>Organizer membership concept · separate from Players Circle.</p><small>Eligibility and enrollment coming soon. No subscription is active.</small></div></div><Button className="fc-host-link" onClick={() => document.getElementById("fc-host-form")?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" })}>Start Hosting<ArrowRight size={16} /></Button></section><section className="fc-section"><p className="fc-muted">Preview only. Requests aren’t sent to restaurants and confirmations aren’t real bookings.</p><div className="fc-progress"><span className="fc-active">1. Game</span><ArrowRight size={14} /><span>2. Venue</span><ArrowRight size={14} /><span>3. Confirm</span><ArrowRight size={14} /><span>4. Publish</span></div><form id="fc-host-form" className="fc-form" onSubmit={e => { e.preventDefault(); p.setBooking(bookingTransition(b, "request")); p.setNotice("Preview request is pending manager approval. No restaurant was contacted."); }}><label>Event date<input type="date" required disabled={!editable} /></label><label>Event time<input type="time" required disabled={!editable} /></label><label>Hosting community<select disabled={!editable}>{PREVIEW_CIRCLES.map(circle => <option key={circle.id}>{circle.name}</option>)}</select></label><label>Team / game<input required value={b.game} onChange={e => p.setBooking({ ...b, game: e.target.value })} disabled={b.status !== "draft" && b.status !== "changes_proposed"} /></label><label>Search or choose venue<input required value={b.venue} onChange={e => p.setBooking({ ...b, venue: e.target.value })} disabled={b.status !== "draft" && b.status !== "changes_proposed"} /></label><label>Room<input disabled={!editable} required value={b.room} onChange={e => p.setBooking({ ...b, room: e.target.value })} /></label><label>Requested seats<input disabled={!editable} required type="number" min="1" value={b.seats || ""} onChange={e => p.setBooking({ ...b, seats: Number(e.target.value) })} /></label><label>Sound preference<select disabled={!editable} value={b.sound} onChange={e => p.setBooking({ ...b, sound: e.target.value })}><option>To be agreed</option><option>Game audio requested</option><option>Shared room audio</option></select></label><BookingFacts /><p>Venue capacity, minimum spend and deposit must be provided and confirmed by the restaurant.</p><label className="fc-checkbox"><input type="checkbox" checked={accepted} onChange={e => setAccepted(e.target.checked)} />I have reviewed the sample terms, version {b.termsVersion}.</label><Button type="submit" disabled={!accepted || !b.seats || !["draft", "changes_proposed"].includes(b.status)}>Request room · preview<ArrowRight /></Button></form><div className="fc-booking-status"><ShieldCheck /><strong>{labels[b.status]}</strong></div><div className="fc-actions"><Button variant="outline" asChild><Link to="/restaurant-preview">Restaurant approval preview</Link></Button><Button variant="outline" asChild><Link to="/watch-parties/$id" params={{ id: b.eventId }}>Event preview</Link></Button>{b.status === "venue_confirmed" && <Button onClick={() => { p.setBooking(bookingTransition(b, "publish")); p.setNotice("Published in the design preview only. No real event or RSVP was created."); }}>Publish event · preview</Button>}<Button variant="ghost" onClick={() => { p.setBooking(PREVIEW_BOOKING); setAccepted(false); }}>Reset preview</Button></div></section></>;
}
export function WatchPartyPage({ id }: { id: string }) {
  const p = useFanCirclePreview();
  const b = p.booking;
  const [rsvp, setRsvp] = useState<"none" | "rsvp" | "waitlist">("none");
  const [notified, setNotified] = useState(false);
  const [added, setAdded] = useState(false);
  const [following, setFollowing] = useState(false);
  const party = anyWatchPartyById(id);
  if (!party) return <EmptyState title="Watch party unavailable" text="No connected public event was found." />;
  const base = party.canonical ? illustrativeCapacity(rsvp === "rsvp") : { reserved: party.reserved, rsvps: party.rsvps, available: party.reserved - party.rsvps };
  const capacity = base;
  const canRsvp = party.canonical && acceptsRsvp(b);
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
      <div className="fc-watch-hero-copy">
        <span className="fc-public-badge"><Monitor size={13} />WATCH PARTY</span>
        <h1>{firstWord}<br />{rest.join(" ")}</h1>
        <div className="fc-watch-event-meta"><span><MapPin size={15} />{party.city}</span><span><CalendarDays size={15} />Game date &amp; time pending</span></div>
        <p><Users size={15} />Hosted by {party.host}</p>
      </div>
    </div>
    <section className="fc-watch-detail-body">
      <div className="fc-capacity-card">
        <div className="fc-capacity-preview">{[{ title: "Reserved Seats", value: capacity.reserved }, { title: "RSVPs", value: capacity.rsvps }, { title: "Spots Left", value: capacity.available }].map(item => <div key={item.title}><strong>{item.value}</strong><small>{item.title}</small></div>)}</div>
        <div className="fc-capacity-meter" aria-hidden="true" />
      </div>
      <p className="fc-watch-demo"><Info size={12} />Illustrative demo only. Not a live RSVP or confirmed booking.</p>
      <Link to="/watch-parties/new" className="fc-watch-booking">
        <CalendarDays size={26} /><div><strong>{canRsvp ? "Booking Confirmed" : "Booking Pending"}</strong><p>{canRsvp ? "Venue confirmed and published in this design preview." : "Venue not yet confirmed. We’re finalizing the venue and details for this watch party."}</p></div><ChevronRight size={20} />
      </Link>
      <div className="fc-watch-detail-grid">
        <div><Volume2 size={22} /><strong>Game Audio</strong><small>{party.canonical ? b.sound : party.sound}</small></div>
        <div><Utensils size={22} /><strong>Venue Terms</strong><small>{party.canonical && b.acceptedVersion === b.termsVersion ? `Version ${b.termsVersion} accepted` : "To be finalized"}</small></div>
        <div><ShieldCheck size={22} /><strong>Venue Status</strong><small className={party.canonical && b.venueConfirmed ? "" : "fc-watch-pending"}>{party.canonical && b.venueConfirmed ? "Confirmed in preview" : "Approval Pending"}</small></div>
      </div>
      <div className="fc-watch-primary-actions">
        <Button className="fc-watch-notify" aria-pressed={notified} onClick={() => { setNotified(!notified); p.setNotice(notified ? "Confirmation notification preview turned off." : "Confirmation notification selected for this preview only. No subscription was created."); }}><Bell size={19} />{notified ? "Notification Selected · Preview" : "Notify Me When Confirmed"}</Button>
        <Button className="fc-watch-rsvp" disabled={!canRsvp} onClick={() => { setRsvp("rsvp"); p.setNotice("RSVP design state only. No attendance or ticket was created."); }}><Check size={18} />{rsvp === "rsvp" ? "RSVP Preview Selected" : canRsvp ? "RSVP · Preview" : "RSVP (Available after confirmation)"}</Button>
        {(canRsvp || rsvp !== "none") && <div className="fc-watch-rsvp-tools"><Button variant="ghost" disabled={!canRsvp} onClick={() => { setRsvp("waitlist"); p.setNotice("Waitlist design state only. No queue position was reserved."); }}>{rsvp === "waitlist" ? "Waitlist preview selected" : "Waitlist · preview"}</Button>{rsvp !== "none" && <Button variant="ghost" onClick={() => setRsvp("none")}><X size={14} />Cancel attendance preview</Button>}</div>}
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