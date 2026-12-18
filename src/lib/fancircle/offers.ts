// Restaurant deals for Where to Watch. Every offer here is a labelled demo: no restaurant, Groupon or sponsor has agreed
// to one, no provider is connected, and nothing can be bought. Providers are a registry, so Groupon is one source among
// several and real offers can later arrive from the company backend in the same `Offer` shape.
import wings from "@/assets/fancircle/deals/deal-wings.jpg.asset.json";
import burger from "@/assets/fancircle/deals/deal-burger.jpg.asset.json";
import nachos from "@/assets/fancircle/deals/deal-nachos.jpg.asset.json";
import drafts from "@/assets/fancircle/deals/deal-drafts.jpg.asset.json";
import pizza from "@/assets/fancircle/deals/deal-pizza.jpg.asset.json";
import partyShot from "@/assets/fancircle/deals/deal-party.jpg.asset.json";

export type OfferProviderId = "fancircle" | "groupon" | "sponsor" | "loyalty";
/** `native` offers are claimed inside FanCircle; the rest are bought or claimed with the provider. None is connected yet. */
export type OfferProvider = { id: OfferProviderId; name: string; label: string; native: boolean; connected: boolean };
export const OFFER_PROVIDERS: Record<OfferProviderId, OfferProvider> = {
  fancircle: { id: "fancircle", name: "FanCircle", label: "FanCircle Exclusive", native: true, connected: false },
  groupon: { id: "groupon", name: "Groupon", label: "Groupon Deal", native: false, connected: false },
  sponsor: { id: "sponsor", name: "Sponsor", label: "Sponsored Offer", native: false, connected: false },
  loyalty: { id: "loyalty", name: "Restaurant rewards", label: "Loyalty Reward", native: false, connected: false },
};

/** A free coupon is claimed, a paid voucher is bought in FanCircle, an external offer is bought or claimed with its provider. */
export type OfferKind = "coupon" | "voucher" | "external";
export const KIND_LABEL: Record<OfferKind, string> = { coupon: "Free coupon", voucher: "Paid voucher", external: "External offer" };
export type RedemptionMethod = "qr" | "provider";
export type Offer = {
  id: string; templateId: string; providerId: OfferProviderId; kind: OfferKind; venueId: string; venueName: string; partyId: string | null;
  gameDay: boolean; title: string; description: string; image: string; originalPrice: number | null; price: number | null; savePercent: number;
  expires: string; soldOut: boolean; eligibility: string[]; redemption: string[]; terms: string[]; redemptionMethod: RedemptionMethod; externalUrl: string | null; demo: true;
};
export type OfferState = "available" | "sold_out" | "expired";
export const STATE_LABEL: Record<OfferState, string> = { available: "Available", sold_out: "Sold out", expired: "Expired" };
/** An expired offer stays expired even when it also sold out. */
export const offerState = (offer: Pick<Offer, "expires" | "soldOut">, today: string): OfferState => today > offer.expires ? "expired" : offer.soldOut ? "sold_out" : "available";
export const offerSavings = (offer: Pick<Offer, "originalPrice" | "price">) => offer.originalPrice !== null && offer.price !== null ? Math.max(0, offer.originalPrice - offer.price) : 0;
export const money = (n: number) => Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`;

type Template = Pick<Offer, "templateId" | "providerId" | "kind" | "gameDay" | "title" | "description" | "image" | "originalPrice" | "price" | "savePercent" | "eligibility" | "redemption" | "terms">;
const DEMO_TERM = "Demo offer for the FanCircle preview. It is not a real promotion and has no cash value.";
const NATIVE_STEPS = ["Activate the coupon in FanCircle.", "Open it in My Deals & Rewards at the restaurant.", "Show the QR code to your server before you order."];
const TEMPLATES: Template[] = [
  { templateId: "wings", providerId: "groupon", kind: "external", gameDay: true, title: "Game Day Wing Special", description: "$30 for $50 worth of food and drinks. Made for watch parties and game days.", image: wings.url, originalPrice: 50, price: 30, savePercent: 40,
    eligibility: ["One per table.", "Dine-in only."], redemption: ["Bought and redeemed with the provider.", "Show the provider's voucher at the restaurant."], terms: [DEMO_TERM, "Not valid with other offers."] },
  { templateId: "circle20", providerId: "fancircle", kind: "coupon", gameDay: false, title: "20% Off Food & Drinks", description: "Twenty percent off your whole table's food and drinks.", image: nachos.url, originalPrice: null, price: null, savePercent: 20,
    eligibility: ["FanCircle account.", "One coupon per fan."], redemption: NATIVE_STEPS, terms: [DEMO_TERM, "Single use.", "Alcohol included only where the law allows."] },
  { templateId: "burger", providerId: "fancircle", kind: "voucher", gameDay: true, title: "Burger & Draft Combo", description: "$12 for a burger, fries and a draft worth $18.", image: burger.url, originalPrice: 18, price: 12, savePercent: 33,
    eligibility: ["Ages 21 and over for the draft.", "Game days only."], redemption: ["Bought in FanCircle once payments are approved.", "Shown as a QR code at the restaurant."], terms: [DEMO_TERM, "One per fan per game day."] },
  { templateId: "nachos", providerId: "fancircle", kind: "coupon", gameDay: true, title: "Half-Price Game Day Nachos", description: "A shareable platter of loaded nachos for $7 instead of $14 while the game is on.", image: nachos.url, originalPrice: 14, price: 7, savePercent: 50,
    eligibility: ["FanCircle account.", "One per table."], redemption: NATIVE_STEPS, terms: [DEMO_TERM, "Single use.", "Dine-in only."] },
  { templateId: "bartab", providerId: "groupon", kind: "external", gameDay: false, title: "$35 Bar Tab for $20", description: "$20 for $35 to spend at the bar.", image: drafts.url, originalPrice: 35, price: 20, savePercent: 43,
    eligibility: ["Ages 21 and over."], redemption: ["Bought and redeemed with the provider."], terms: [DEMO_TERM, "Limited quantity."] },
  { templateId: "pizza", providerId: "sponsor", kind: "external", gameDay: false, title: "Two Pizzas for $25", description: "Two large pizzas for the table, $25 instead of $40.", image: pizza.url, originalPrice: 40, price: 25, savePercent: 38,
    eligibility: ["Tables of four or more."], redemption: ["Claimed with the sponsor."], terms: [DEMO_TERM] },
];

function hash(text: string): number { let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
const iso = (d: Date) => d.toISOString().slice(0, 10);
const validDay = (today: string) => /^\d{4}-\d{2}-\d{2}$/.test(today);
/** Demo offers run to the end of next month; the expired example ended yesterday. */
function expiry(today: string, expired: boolean): string {
  const [y = 2026, m = 1, d = 1] = today.split("-").map(Number);
  return iso(expired ? new Date(Date.UTC(y, m - 1, d - 1)) : new Date(Date.UTC(y, m + 1, 0)));
}
export const offerId = (venueId: string, templateId: string) => `${venueId}~${templateId}`;
export type OfferRef = { kind: "venue"; venueId: string; templateId: string } | { kind: "party"; partyId: string };
export function parseOfferId(id: string): OfferRef | null {
  const [head, tail, extra] = id.split("~");
  if (!head || !tail || extra !== undefined) return null;
  if (head === "party") return { kind: "party", partyId: tail };
  return /^[A-Za-z0-9_-]{10,200}$/.test(head) && TEMPLATES.some(t => t.templateId === tail) ? { kind: "venue", venueId: head, templateId: tail } : null;
}

/**
 * The demo offers a restaurant carries, chosen from its ID so a place always shows the same ones. About two in five
 * places carry none, and some carry a sold-out or an expired example, so every state can be seen.
 */
export function demoOffers(venue: { id: string; name: string }, today: string): Offer[] {
  if (!validDay(today)) return [];
  const h = hash(venue.id);
  if (h % 5 < 2) return [];
  const start = (h >>> 3) % TEMPLATES.length, count = 1 + (h >>> 6) % 3;
  return Array.from({ length: count }, (_, i) => TEMPLATES[(start + i) % TEMPLATES.length]!).map(t => {
    const expired = t.templateId === "pizza" && (h >>> 9) % 2 === 0;
    return { ...t, id: offerId(venue.id, t.templateId), venueId: venue.id, venueName: venue.name, partyId: null, expires: expiry(today, expired), soldOut: t.templateId === "bartab" && (h >>> 10) % 2 === 0,
      redemptionMethod: OFFER_PROVIDERS[t.providerId].native ? "qr" : "provider", externalUrl: null, demo: true };
  });
}
/** The demo offer a restaurant could give a watch party's guests. Claimed only by fans who are going; separate from the RSVP and the table. */
export function partyOffer(party: { id: string; title: string; venue: string }, today: string): Offer | null {
  if (!validDay(today)) return null;
  return { id: `party~${party.id}`, templateId: "party", providerId: "fancircle", kind: "coupon", venueId: "", venueName: party.venue, partyId: party.id, gameDay: true, title: "20% Off Food for Watch Party Guests",
    description: `An example of what a restaurant could offer fans going to ${party.title}: 20% off food on the day.`, image: partyShot.url, originalPrice: null, price: null, savePercent: 20, expires: expiry(today, false), soldOut: false,
    eligibility: ["You are going to this watch party.", "One coupon per guest."], redemption: NATIVE_STEPS, terms: [DEMO_TERM, "Single use.", "Your RSVP and the table booking stay separate from this coupon."], redemptionMethod: "qr", externalUrl: null, demo: true };
}

export type DealSummary = { count: number; maxSave: number; gameDay: boolean; exclusive: boolean; groupon: boolean };
/** What a restaurant card says about its deals: only offers a fan can still use count. */
export function dealSummary(offers: Offer[], today: string): DealSummary {
  const open = offers.filter(o => offerState(o, today) === "available");
  return { count: open.length, maxSave: open.reduce((max, o) => Math.max(max, o.savePercent), 0), gameDay: open.some(o => o.gameDay), exclusive: open.some(o => o.providerId === "fancircle"), groupon: open.some(o => o.providerId === "groupon") };
}
export const PROMO_FILTERS = ["All", "Deals Available", "Game Day Specials", "FanCircle Exclusives", "Groupon Offers", "Watch Parties", "Near You"] as const;
export type PromoFilter = typeof PROMO_FILTERS[number];
export const readPromo = (value: unknown): PromoFilter => PROMO_FILTERS.find(f => f === value) ?? "All";
/** Whether a restaurant passes a deal filter. Restaurants without deals pass every filter that is not about deals. */
export function matchesPromo(summary: DealSummary | undefined, promo: PromoFilter): boolean {
  if (promo === "Deals Available") return !!summary?.count;
  if (promo === "Game Day Specials") return !!summary?.gameDay;
  if (promo === "FanCircle Exclusives") return !!summary?.exclusive;
  if (promo === "Groupon Offers") return !!summary?.groupon;
  return true;
}
/** Orders offers for a featured row so the same deal does not repeat side by side: one of each kind in turn, best saving first. */
export function spreadOffers(offers: Offer[]): Offer[] {
  const groups = new Map<string, Offer[]>();
  for (const o of [...offers].sort((a, b) => b.savePercent - a.savePercent)) groups.set(o.templateId, [...(groups.get(o.templateId) ?? []), o]);
  const lists = [...groups.values()], out: Offer[] = [];
  for (let i = 0; out.length < offers.length; i++) for (const list of lists) { const o = list[i]; if (o) out.push(o); }
  return out;
}
export const DISTANCE_CHOICES = [1, 3, 5, 10, 25] as const;

// ───── The fan's wallet (session-only preview) ─────
export type WalletEntry = { offer: Offer; saved: boolean; code: string | null; activatedOn: string | null; redeemedOn: string | null };
export type ActivateResult = "activated" | "already_active" | "already_redeemed" | "not_native" | "paid" | "sold_out" | "expired" | "needs_rsvp";
export const ACTIVATE_MESSAGE: Record<ActivateResult, string> = {
  activated: "Demo coupon activated. Find it in My Deals & Rewards.", already_active: "You already have this coupon. A coupon can be claimed once.", already_redeemed: "You already used this coupon. It can't be claimed again.",
  not_native: "This offer comes from another provider and isn't claimed in FanCircle.", paid: "Paid vouchers can't be bought yet. Nothing was charged.", sold_out: "This offer is sold out.", expired: "This offer has expired.", needs_rsvp: "RSVP to the watch party first to claim this offer.",
};
const upsert = (wallet: WalletEntry[], entry: WalletEntry) => wallet.some(e => e.offer.id === entry.offer.id) ? wallet.map(e => e.offer.id === entry.offer.id ? entry : e) : [...wallet, entry];
/** Saves or un-saves a deal. Un-saving a deal that was never activated removes it; an activated one keeps its coupon. */
export function toggleSaved(wallet: WalletEntry[], offer: Offer): WalletEntry[] {
  const mine = wallet.find(e => e.offer.id === offer.id);
  if (!mine) return [...wallet, { offer, saved: true, code: null, activatedOn: null, redeemedOn: null }];
  return mine.saved && !mine.code ? wallet.filter(e => e !== mine) : upsert(wallet, { ...mine, saved: !mine.saved });
}
/** Claims a free FanCircle coupon once. Paid vouchers and other providers' offers are never claimed or bought here. */
export function activateOffer(wallet: WalletEntry[], offer: Offer, today: string, going = true): { wallet: WalletEntry[]; result: ActivateResult } {
  const mine = wallet.find(e => e.offer.id === offer.id), state = offerState(offer, today);
  const result: ActivateResult = mine?.redeemedOn ? "already_redeemed" : mine?.code ? "already_active" : !OFFER_PROVIDERS[offer.providerId].native ? "not_native" : offer.kind !== "coupon" ? "paid"
    : state === "expired" ? "expired" : state === "sold_out" ? "sold_out" : offer.partyId && !going ? "needs_rsvp" : "activated";
  if (result !== "activated") return { wallet, result };
  const code = `DEMO-${hash(offer.id).toString(36).toUpperCase().padStart(7, "0")}`;
  return { wallet: upsert(wallet, { offer, saved: mine?.saved ?? false, code, activatedOn: today, redeemedOn: null }), result };
}
/** Marks an active demo coupon as used. A coupon is used once, and never after it expires. */
export function redeemDemo(wallet: WalletEntry[], id: string, today: string): WalletEntry[] {
  return wallet.map(e => e.offer.id === id && e.code && !e.redeemedOn && offerState(e.offer, today) !== "expired" ? { ...e, redeemedOn: today } : e);
}
export type WalletEvent = { id: string; title: string; venue: string; what: "Activated" | "Redeemed"; on: string };
export function walletView(wallet: WalletEntry[], today: string) {
  const expired = wallet.filter(e => !e.redeemedOn && offerState(e.offer, today) === "expired");
  const live = wallet.filter(e => !e.redeemedOn && !expired.includes(e));
  const saved = live.filter(e => e.saved && !e.code), active = live.filter(e => !!e.code), redeemed = wallet.filter(e => !!e.redeemedOn);
  const history: WalletEvent[] = wallet.flatMap(e => [
    ...(e.activatedOn ? [{ id: `${e.offer.id}:a`, title: e.offer.title, venue: e.offer.venueName, what: "Activated" as const, on: e.activatedOn }] : []),
    ...(e.redeemedOn ? [{ id: `${e.offer.id}:r`, title: e.offer.title, venue: e.offer.venueName, what: "Redeemed" as const, on: e.redeemedOn }] : []),
  ]).reverse();
  /** Vouchers cannot be bought yet, so this list stays empty until payments are approved. */
  const purchased: WalletEntry[] = [];
  return { saved, active, purchased, redeemed, expired, history, potentialSavings: [...saved, ...active].reduce((sum, e) => sum + offerSavings(e.offer), 0) };
}
export const WALLET_TABS = ["Saved", "Active", "Vouchers", "Redeemed", "Expired", "History"] as const;
export type WalletTab = typeof WALLET_TABS[number];
export const readWalletTab = (value: unknown): WalletTab => WALLET_TABS.find(t => t === value) ?? "Saved";
export const expiresLabel = (date: string) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
