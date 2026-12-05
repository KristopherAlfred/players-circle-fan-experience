import type React from "react";
import { ArrowRight, CalendarDays, MapPin, Ticket } from "lucide-react";
import { eventArtwork } from "@/lib/circleEvents/eventPresentation";
import { SponsorLogo } from "./SponsorLogo";
import { sponsorKey, sponsorVariables } from "@/lib/circleEvents/sponsorAssets";
import { useSponsorAsset } from "@/lib/circleEvents/useSponsorAsset";
import { sponsorshipStatus } from "@/lib/circleEvents/model";
import { findBrand } from "@/lib/circleEvents/brandCatalog";
import { useContext } from "react";
import { BrandIdentityContext } from "@/components/brandStudio/BrandIdentityContext";
import { providerBrand } from "@/lib/brandStudio/brandfetch";
import { BRAND_DOMAINS } from "@/lib/circleEvents/brandCatalog";

type CardEvent = { title: string; city: string; venue?: string | null; capacity?: number | null; starts_at: string | null; hero_image_url: string | null; page: unknown; athletes?: { full_name: string | null } | null };

/** Cinematic sponsored event poster used in the Events library, the studio preview and the Players Circle fan app. */
export function CircleEventCard({ ev, artworkUrl }: { ev: CardEvent; artworkUrl?: string }) {
  const artwork = artworkUrl ?? eventArtwork(ev);
  const page = (ev.page ?? {}) as { accent?: string; sponsors?: { name: string; logo_url?: string; confirmed?: boolean }[]; tickets?: { price?: number }[] };
  const sp = (page.sponsors ?? []).find(s => s.name?.trim());
  const identity = useSponsorAsset(sp?.name ?? "");
  const resolved = useContext(BrandIdentityContext);
  const personalColor = resolved && resolved.canonical_name === sp?.name ? resolved.primary_color : providerBrand(BRAND_DOMAINS[findBrand(sp?.name ?? "")?.name ?? ""])?.color;
  const date = ev.starts_at ? new Date(ev.starts_at).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }) : null;
  const place = [ev.venue, ev.city].filter(Boolean).join(" · ");
  const paid = (page.tickets ?? []).some(t => (t.price ?? 0) > 0);
  const availability = paid ? "Tickets available" : ev.capacity ? `Free RSVP · ${ev.capacity} spots` : "Free RSVP";
  return (
    <div className="ce-poster" data-brand={sponsorKey(sp?.name ?? "") || "none"} style={identity ? sponsorVariables(identity) : brandFallback(sp?.name, personalColor ?? page.accent)}>
      {artwork ? <img className="ce-poster-img" src={artwork} alt="" loading="lazy" /> : <div className="ce-poster-img" />}
      <div className="ce-poster-light" />
      <div className="ce-poster-shade" />
      <div className="ce-poster-copy">
        {sp && <div className="ce-poster-brand"><SponsorLogo sponsor={sp} slot="card" /><span className="ce-poster-brand-meta"><span>Presents</span>{sp.confirmed === true && <em data-confirmed="true">{sponsorshipStatus(sp)}</em>}</span></div>}
        <p className="ce-poster-title">{ev.title || "Untitled event"}</p>
        {ev.athletes?.full_name && ev.athletes.full_name !== "Athlete" && <p className="ce-poster-athlete">{ev.athletes.full_name}</p>}
        <div className="ce-poster-facts">
          {place && <span><MapPin size={12} />{place}</span>}
          {date && <span><CalendarDays size={12} />{date}</span>}
          <span><Ticket size={12} />{availability}</span>
        </div>
      </div>
      <span className="ce-poster-cta">View event <ArrowRight size={13} /></span>
      {sp && sp.confirmed !== true && <small className="ce-demo-note">Demo</small>}
    </div>
  );
}

/** Brands without a library identity still get their own colour (catalog colour, then the event accent). */
function brandFallback(name: string | undefined, accent?: string) {
  const color = accent || (name && findBrand(name)?.color);
  return color ? ({ "--ce-brand": color, "--ce-brand-text": "#FFFFFF", "--ce-brand-accent": color } as React.CSSProperties) : {};
}
