import { describe, expect, it } from "vitest";
import { spreadOffers, OFFER_PROVIDERS, activateOffer, dealSummary, demoOffers, matchesPromo, offerState, parseOfferId, partyOffer, redeemDemo, toggleSaved, walletView, type Offer } from "@/lib/fancircle/offers";

const TODAY = "2026-12-16";
const ids = Array.from({ length: 60 }, (_, i) => `ChIJdemoPlace${String(i).padStart(4, "0")}`);
const all = ids.flatMap(id => demoOffers({ id, name: `Bar ${id}` }, TODAY));
const pick = (test: (o: Offer) => boolean) => { const found = all.find(test); if (!found) throw new Error("no such demo offer"); return found; };
const coupon = () => pick(o => o.providerId === "fancircle" && o.kind === "coupon" && offerState(o, TODAY) === "available");

describe("restaurant deals", () => {
  it("marks every offer as a demo with no provider connected and no purchase link", () => {
    expect(all.length).toBeGreaterThan(20);
    expect(all.every(o => o.demo === true && o.externalUrl === null)).toBe(true);
    expect(Object.values(OFFER_PROVIDERS).every(p => !p.connected)).toBe(true);
  });
  it("keeps restaurants without deals and gives a place the same offers every time", () => {
    expect(ids.some(id => demoOffers({ id, name: "x" }, TODAY).length === 0)).toBe(true);
    expect(demoOffers({ id: ids[3]!, name: "x" }, TODAY)).toEqual(demoOffers({ id: ids[3]!, name: "x" }, TODAY));
    expect(demoOffers({ id: ids[3]!, name: "x" }, "")).toEqual([]);
  });
  it("matches the brief's example: $30 for $50, save 40%, Groupon", () => {
    expect(pick(o => o.templateId === "wings")).toMatchObject({ title: "Game Day Wing Special", price: 30, originalPrice: 50, savePercent: 40, providerId: "groupon", kind: "external" });
  });
  it("counts only offers a fan can still use on a restaurant card", () => {
    const base = coupon();
    const offers = [base, { ...base, id: "b", savePercent: 90, soldOut: true }, { ...base, id: "c", savePercent: 80, expires: "2026-12-15" }];
    expect(dealSummary(offers, TODAY)).toMatchObject({ count: 1, maxSave: base.savePercent });
    expect(offerState({ expires: TODAY, soldOut: false }, TODAY)).toBe("available");
    expect(offerState({ expires: "2026-12-15", soldOut: true }, TODAY)).toBe("expired");
  });
  it("lets a restaurant with no deals through every filter that is not about deals", () => {
    expect(matchesPromo(undefined, "All")).toBe(true);
    expect(matchesPromo(undefined, "Near You")).toBe(true);
    expect(matchesPromo(undefined, "Deals Available")).toBe(false);
    expect(matchesPromo({ count: 1, maxSave: 40, gameDay: false, exclusive: false, groupon: true }, "Groupon Offers")).toBe(true);
    expect(matchesPromo({ count: 1, maxSave: 40, gameDay: false, exclusive: false, groupon: true }, "FanCircle Exclusives")).toBe(false);
  });
  it("never puts the same deal side by side in a featured row while others remain", () => {
    const row = spreadOffers(all.filter(o => o.gameDay));
    expect(row).toHaveLength(all.filter(o => o.gameDay).length);
    expect(new Set(row.slice(0, 3).map(o => o.templateId)).size).toBe(3);
  });
  it("reads only well-formed deal links", () => {
    const offer = coupon();
    expect(parseOfferId(offer.id)).toEqual({ kind: "venue", venueId: offer.venueId, templateId: offer.templateId });
    expect(parseOfferId("party~bulls-night")).toEqual({ kind: "party", partyId: "bulls-night" });
    expect(parseOfferId(`${offer.venueId}~nope`)).toBeNull();
    expect(parseOfferId("x")).toBeNull();
  });
});

describe("deal wallet", () => {
  it("claims a free FanCircle coupon once and refuses a second claim", () => {
    const offer = coupon();
    const first = activateOffer([], offer, TODAY);
    expect(first.result).toBe("activated");
    expect(first.wallet[0]?.code).toMatch(/^DEMO-/);
    const again = activateOffer(first.wallet, offer, TODAY);
    expect(again.result).toBe("already_active");
    expect(again.wallet).toHaveLength(1);
  });
  it("never buys a paid voucher or another provider's offer", () => {
    expect(activateOffer([], pick(o => o.kind === "voucher"), TODAY)).toMatchObject({ result: "paid", wallet: [] });
    expect(activateOffer([], pick(o => o.providerId === "groupon"), TODAY)).toMatchObject({ result: "not_native", wallet: [] });
    expect(walletView(toggleSaved([], pick(o => o.kind === "voucher")), TODAY).purchased).toEqual([]);
  });
  it("refuses sold-out and expired coupons", () => {
    const offer = coupon();
    expect(activateOffer([], { ...offer, soldOut: true }, TODAY).result).toBe("sold_out");
    expect(activateOffer([], { ...offer, expires: "2026-12-01" }, TODAY).result).toBe("expired");
  });
  it("uses a coupon only once", () => {
    const offer = coupon();
    const used = redeemDemo(activateOffer([], offer, TODAY).wallet, offer.id, TODAY);
    const view = walletView(used, TODAY);
    expect(view.redeemed).toHaveLength(1);
    expect(view.active).toHaveLength(0);
    expect(view.history.map(h => h.what)).toEqual(["Redeemed", "Activated"]);
    expect(redeemDemo(used, offer.id, "2026-12-17")[0]?.redeemedOn).toBe(TODAY);
    expect(activateOffer(used, offer, TODAY).result).toBe("already_redeemed");
  });
  it("gives the watch party coupon only to fans who are going", () => {
    const offer = partyOffer({ id: "bulls-night", title: "Bulls Night", venue: "The Sample Tap" }, TODAY)!;
    expect(activateOffer([], offer, TODAY, false)).toMatchObject({ result: "needs_rsvp", wallet: [] });
    expect(activateOffer([], offer, TODAY, true).result).toBe("activated");
  });
  it("adds up potential savings from saved and active deals, and files expired ones separately", () => {
    const wings = pick(o => o.templateId === "wings"), nachos = pick(o => o.templateId === "nachos" && offerState(o, TODAY) === "available");
    let wallet = toggleSaved([], wings);
    wallet = activateOffer(wallet, nachos, TODAY).wallet;
    wallet = toggleSaved(wallet, { ...wings, id: "old", expires: "2026-12-01" });
    const view = walletView(wallet, TODAY);
    expect(view.potentialSavings).toBe(27);
    expect(view.saved.map(e => e.offer.id)).toEqual([wings.id]);
    expect(view.expired.map(e => e.offer.id)).toEqual(["old"]);
    expect(toggleSaved(toggleSaved([], wings), wings)).toEqual([]);
  });
});
