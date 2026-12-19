// Restaurant deals on the phone, following the website's rules: every offer is a labelled demo, a free FanCircle coupon
// is claimed once, and paid vouchers and other providers' offers are never bought or claimed here.
import { RAW_OFFERS, type RawOffer } from "./content";

export type Offer = RawOffer & { expires: string };
export type OfferState = "available" | "sold_out" | "expired";
export type WalletEntry = { id: string; saved: boolean; code: string | null; activatedOn: string | null; redeemedOn: string | null };
export type ActivateResult = "activated" | "already_active" | "already_redeemed" | "not_native" | "paid" | "sold_out" | "expired" | "needs_rsvp";

export const PROVIDER_LABEL: Record<RawOffer["providerId"], string> = { fancircle: "FanCircle Exclusive", groupon: "Groupon Deal", sponsor: "Sponsored Offer", loyalty: "Loyalty Reward" };
export const KIND_LABEL: Record<RawOffer["kind"], string> = { coupon: "Free coupon", voucher: "Paid voucher", external: "External offer" };
export const STATE_LABEL: Record<OfferState, string> = { available: "Available", sold_out: "Sold out", expired: "Expired" };
export const ACTIVATE_MESSAGE: Record<ActivateResult, string> = {
  activated: "Demo coupon activated. Find it in My Deals & Rewards.",
  already_active: "You already have this coupon. A coupon can be claimed once.",
  already_redeemed: "You already used this coupon. It can't be claimed again.",
  not_native: "This offer comes from another provider and isn't claimed in FanCircle.",
  paid: "Paid vouchers can't be bought yet. Nothing was charged.",
  sold_out: "This offer is sold out.",
  expired: "This offer has expired.",
  needs_rsvp: "Say you're going to the watch party first to claim this offer.",
};

const pad = (n: number) => String(n).padStart(2, "0");
export const today = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** Demo offers run to the end of next month. */
export function expiry(day: string): string {
  const [y, m] = day.split("-").map(Number);
  const end = new Date(Date.UTC(y, m + 1, 0));
  return end.toISOString().slice(0, 10);
}
export const offersOn = (day: string): Offer[] => RAW_OFFERS.map((o) => ({ ...o, expires: expiry(day) }));
export const offerById = (id: string, day: string) => offersOn(day).find((o) => o.id === id);
export const offerForParty = (partyId: string, day: string) => offersOn(day).find((o) => o.partyId === partyId);
/** An expired offer stays expired even when it also sold out. */
export const offerState = (offer: Pick<Offer, "expires" | "soldOut">, day: string): OfferState => (day > offer.expires ? "expired" : offer.soldOut ? "sold_out" : "available");
export const money = (n: number) => (Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`);
export const savings = (o: Pick<Offer, "originalPrice" | "price">) => (o.originalPrice !== null && o.price !== null ? Math.max(0, o.originalPrice - o.price) : 0);

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
const put = (wallet: WalletEntry[], entry: WalletEntry) => (wallet.some((e) => e.id === entry.id) ? wallet.map((e) => (e.id === entry.id ? entry : e)) : [...wallet, entry]);

/** Saves or un-saves a deal. Un-saving a deal that was never activated removes it; an activated one keeps its coupon. */
export function toggleSaved(wallet: WalletEntry[], id: string): WalletEntry[] {
  const mine = wallet.find((e) => e.id === id);
  if (!mine) return [...wallet, { id, saved: true, code: null, activatedOn: null, redeemedOn: null }];
  return mine.saved && !mine.code ? wallet.filter((e) => e !== mine) : put(wallet, { ...mine, saved: !mine.saved });
}
/** Claims a free FanCircle coupon once. Paid vouchers and other providers' offers are never claimed or bought here. */
export function activateOffer(wallet: WalletEntry[], offer: Offer, day: string, going = true): { wallet: WalletEntry[]; result: ActivateResult } {
  const mine = wallet.find((e) => e.id === offer.id);
  const state = offerState(offer, day);
  const result: ActivateResult = mine?.redeemedOn ? "already_redeemed" : mine?.code ? "already_active" : offer.providerId !== "fancircle" ? "not_native" : offer.kind !== "coupon" ? "paid"
    : state === "expired" ? "expired" : state === "sold_out" ? "sold_out" : offer.partyId && !going ? "needs_rsvp" : "activated";
  if (result !== "activated") return { wallet, result };
  const code = `DEMO-${hash(offer.id).toString(36).toUpperCase().padStart(7, "0")}`;
  return { wallet: put(wallet, { id: offer.id, saved: mine?.saved ?? false, code, activatedOn: day, redeemedOn: null }), result };
}
/** Marks an active demo coupon as used: once, and never after it expires. */
export function redeemDemo(wallet: WalletEntry[], offer: Offer, day: string): WalletEntry[] {
  return wallet.map((e) => (e.id === offer.id && e.code && !e.redeemedOn && offerState(offer, day) !== "expired" ? { ...e, redeemedOn: day } : e));
}
