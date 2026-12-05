import { ArrowRight, CalendarDays, Clock, Gift, MapPin, Ticket, Users } from "lucide-react";
import { type CircleEvent, presentedBy, priceLabel, safeAccent, sponsorshipStatus } from "@/lib/circleEvents/model";
import { Button } from "@/components/ui/button";
import { eventArtwork } from "@/lib/circleEvents/eventPresentation";
import { athletePhoto } from "@/lib/circleEvents/athletePhotos";
import { SponsorLogo } from "./SponsorLogo";
import { sponsorVariables } from "@/lib/circleEvents/sponsorAssets";
import { useSponsorAsset } from "@/lib/circleEvents/useSponsorAsset";
import { findBrand } from "@/lib/circleEvents/brandCatalog";

/** The fan-facing event page. The editor preview and the fan app both render this exact component. */
export function EventExperience({ ev, hostName, cohostNames = [], spotsTaken, cta, accentOverride, logoStyle, artworkUrl }: { ev: CircleEvent; hostName: string; cohostNames?: string[]; spotsTaken?: number; cta?: React.ReactNode; accentOverride?: string; logoStyle?: string; artworkUrl?: string }) {
  const artwork = artworkUrl ?? eventArtwork(ev) ?? athletePhoto(hostName, ev.title);
  const accent = safeAccent(ev.page.accent);
  const sponsor = presentedBy(ev.page.sponsors);
  const sp = (ev.page.sponsors ?? []).find(s => s.name?.trim());
  const identity = useSponsorAsset(sp?.name ?? "");
  const d = ev.starts_at ? new Date(ev.starts_at) : null;
  const day = d ? d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "Date TBA";
  const time = d ? d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }) : null;
  return (
    <div className="ce-exp" style={{ ...sponsorVariables(identity), ["--ce-accent" as string]: accentOverride ?? identity?.primary_color ?? (sp ? findBrand(sp.name)?.color : undefined) ?? accent, ["--ce-hero-art" as string]: artwork ? `url("${artwork}")` : "none" }} data-brand-tint={sp ? "true" : undefined} data-logo-style={logoStyle}>
      <div className="ce-hero">
        {ev.hero_video_url ? <video src={ev.hero_video_url} poster={artwork ?? undefined} autoPlay muted loop playsInline /> : artwork ? <img src={artwork} alt="" /> : <div className="ce-hero-blank" />}
        <div className="ce-hero-fade" />
      </div>
      <header className="ce-event-heading">
        {sp && <div className="ce-hero-brand" aria-label={sponsor ?? undefined}><SponsorLogo sponsor={sp} slot="hero" /><span>Presents</span>{sp.confirmed === true ? <em className="ce-sponsorship-tag" data-confirmed="true">{sponsorshipStatus(sp)}</em> : <small className="ce-demo-caption">Demo event · sponsorship unconfirmed</small>}</div>}
        <div className="ce-hero-text">
          <p className="ce-kicker">{hostName}{cohostNames.length ? ` + ${cohostNames.join(", ")}` : ""}</p>
          <h1>{ev.title || "Untitled event"}</h1>
          <span className="ce-underline" />
        </div>
      </header>
      <div className="ce-body">
        <ul className="ce-facts ce-facts-row">
          <li><CalendarDays size={15} />{day}</li>
          {time && <li><Clock size={15} />{time}</li>}
          <li><MapPin size={15} />{ev.city || ev.venue || "Location TBA"}</li>
        </ul>
        {ev.giveaways.length > 0 && <div className="ce-perks">{ev.giveaways.slice(0, 3).map((g, i) => <div key={i}><Gift size={20} /><span>{g.title}</span></div>)}</div>}
        {ev.description && <section className="ce-details"><h3 className="ce-details-h">Event Details</h3><p className="ce-desc">{ev.description}</p></section>}
        <ul className="ce-facts">
          {ev.venue && <li><MapPin size={15} />{[ev.venue, ev.city].filter(Boolean).join(", ")}</li>}
          {ev.capacity != null && <li><Users size={15} />{spotsTaken != null ? `${Math.max(0, ev.capacity - spotsTaken)} of ${ev.capacity} spots left` : `${ev.capacity} spots`}{ev.min_age ? ` · ${ev.min_age}+` : ""}</li>}
        </ul>
        {cta ?? ((ev.rsvp_required || ev.ticket_tiers.length > 0) && <Button type="button" className="ce-cta">{ev.page.rsvp_label || (ev.ticket_tiers.some(t => t.price > 0) ? "Get tickets" : "RSVP now")}<i><ArrowRight size={16} /></i></Button>)}
        {ev.ticket_tiers.length > 0 && <section><h2><Ticket size={15} />Tickets</h2>{ev.ticket_tiers.map((t, i) => <div key={i} className="ce-row"><span>{t.name || "Ticket"}</span><span>{priceLabel(t.price)}{t.quantity ? ` · ${t.quantity} left` : ""}</span></div>)}</section>}
        {ev.giveaways.length > 3 && <section><h2><Gift size={15} />Giveaways & rewards</h2>{ev.giveaways.map((g, i) => <div key={i} className="ce-card"><strong>{g.title}</strong>{g.detail && <p>{g.detail}</p>}</div>)}</section>}
        {ev.page.offer && <section className="ce-offer"><p>{ev.page.offer}</p></section>}
        {(ev.page.schedule?.length ?? 0) > 0 && <section><h2>Schedule</h2>{(ev.page.schedule ?? []).map((s, i) => <div key={i} className="ce-row"><span>{s.time}</span><span>{s.label}</span></div>)}</section>}
        {(ev.page.gallery?.length ?? 0) > 0 && <section><h2>Gallery</h2><div className="ce-gallery">{(ev.page.gallery ?? []).map((g, i) => <img key={i} src={g} alt="" />)}</div></section>}
        {(ev.page.faq?.length ?? 0) > 0 && <section><h2>FAQ</h2>{(ev.page.faq ?? []).map((f, i) => <details key={i} className="ce-faq"><summary>{f.q}</summary><p>{f.a}</p></details>)}</section>}
        {!!ev.page.sponsors?.length && <section className="ce-logos">{ev.page.sponsors.map((s, i) => <SponsorLogo key={i} sponsor={s} slot="strip" />)}</section>}
      </div>
    </div>
  );
}
