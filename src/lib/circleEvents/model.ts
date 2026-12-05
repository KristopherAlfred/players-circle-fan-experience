/** Shape of the editable event experience, shared by the editor, the preview and the fan app. */
export type TicketTier = { name: string; price: number; quantity: number | null };
export type Giveaway = { title: string; detail: string };
export type FaqItem = { q: string; a: string };
export type ScheduleItem = { time: string; label: string };
export type EventPage = { accent?: string; sponsors?: { name: string; logo_url?: string; confirmed?: boolean }[]; schedule?: ScheduleItem[]; faq?: FaqItem[]; gallery?: string[]; offer?: string; rsvp_label?: string };

export type CircleEvent = {
  id: string; athlete_id: string; title: string; event_type: string; description: string; venue: string; city: string;
  starts_at: string | null; capacity: number | null; min_age: number | null; sponsorship_available: boolean; status: string;
  hero_image_url: string | null; hero_video_url: string | null; ticket_tiers: TicketTier[]; giveaways: Giveaway[];
  cohost_athlete_ids: string[]; rsvp_required: boolean; page: EventPage; review_note: string | null;
};

const HEX = /^#[0-9a-fA-F]{6}$/;
/** Only a safe 6-digit hex accent reaches inline styles. */
export const safeAccent = (c?: string) => (c && HEX.test(c) ? c : "#e3241b");
export const priceLabel = (p: number) => (p <= 0 ? "Free" : `$${p.toFixed(2).replace(/\.00$/, "")}`);
/** Sponsorships are examples until a signed deal is recorded on the event; never imply confirmation. */
export const sponsorshipStatus = (sponsor?: { confirmed?: boolean }) => (sponsor?.confirmed === true ? "Confirmed partner" : "Demo partnership");
export const presentedBy = (sponsors?: { name: string }[]) => {
  const n = (sponsors ?? []).map(s => s.name.trim()).filter(Boolean);
  return n.length ? `Presented by ${n.length > 1 ? n.slice(0, -1).join(", ") + " & " + n[n.length - 1] : n[0]}` : null;
};
