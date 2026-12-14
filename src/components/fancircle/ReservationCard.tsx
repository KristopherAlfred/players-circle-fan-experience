import { Link } from "@tanstack/react-router";
import { ArrowUpRight, CalendarDays, Navigation, Tv, Users, UtensilsCrossed, X } from "lucide-react";
import { reservationDay, reservationWhen, type Reservation } from "@/lib/fancircle/reservations";
import { useFanCirclePreview } from "./PreviewContext";

/** One confirmed preview booking, drawn the same on Home, the calendar, the profile and My Events. */
export function ReservationCard({ reservation: r, manage = false }: { reservation: Reservation; manage?: boolean }) {
  const p = useFanCirclePreview();
  const day = r.date ? reservationDay(r.date) : null;
  return <article className="fc-resv" data-mode={r.mode}>
    <span className="fc-resv-day" aria-hidden="true">{day ? <><small>{day.weekday}</small><strong>{day.day}</strong><small>{day.month}</small></> : r.mode === "party" ? <Tv size={20} /> : <UtensilsCrossed size={20} />}</span>
    <div className="fc-resv-copy">
      <small className="fc-resv-kind">{r.mode === "party" ? "Watch party" : "Table"} · Preview booking</small>
      <strong>{r.venue}</strong>
      <p><CalendarDays size={11} aria-hidden="true" />{reservationWhen(r)}</p>
      <p><Users size={11} aria-hidden="true" />{r.guests} {r.guests === 1 ? "person" : "people"}{r.game ? ` · ${r.game}` : ""}</p>
    </div>
    <div className="fc-resv-actions">
      {!manage ? <Link to="/my-events" aria-label={`Open your reservation at ${r.venue} in My Events`}><ArrowUpRight size={15} /></Link>
        : <>
          {r.mode === "party" && r.eventId ? <Link to="/watch-parties/$id" params={{ id: r.eventId }} aria-label={`View your watch party at ${r.venue}`}><ArrowUpRight size={15} /></Link>
            : r.mapsUrl ? <a href={r.mapsUrl} target="_blank" rel="noopener noreferrer" aria-label={`Directions to ${r.venue}`}><Navigation size={14} /></a> : null}
          <button type="button" aria-label={`Remove your reservation at ${r.venue}`} onClick={() => { p.removeReservation(r.id); p.setNotice("Reservation removed from this preview. No restaurant was contacted."); }}><X size={14} /></button>
        </>}
    </div>
  </article>;
}

/** Home: the fan's bookings, soonest first. Draws nothing until something is booked. */
export function HomeReservations() {
  const p = useFanCirclePreview();
  if (!p.reservations.length) return null;
  return <section className="fc-hsec" aria-label="Your reservations">
    <div className="fc-hsec-head"><h2>Your Reservations</h2><Link className="fc-hsec-more" to="/my-events">My Events<ArrowUpRight aria-hidden="true" /></Link></div>
    <div className="fc-hresv">{p.reservations.slice(0, 2).map(r => <ReservationCard key={r.id} reservation={r} />)}</div>
  </section>;
}
