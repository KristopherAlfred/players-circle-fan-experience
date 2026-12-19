import { expect, test } from "bun:test";

import { activateOffer, expiry, offersOn, offerState, redeemDemo, toggleSaved } from "./deals";

const DAY = "2026-12-19";
const offers = offersOn(DAY);
const free = offers.find((o) => o.providerId === "fancircle" && o.kind === "coupon" && !o.partyId && !o.soldOut)!;
const party = offers.find((o) => o.partyId)!;

test("every offer is a demo that runs to the end of next month", () => {
  expect(offers.length).toBeGreaterThan(0);
  expect(expiry(DAY)).toBe("2027-01-31");
  expect(offerState(free, DAY)).toBe("available");
  expect(offerState(free, "2027-02-01")).toBe("expired");
});

test("a free FanCircle coupon is claimed once", () => {
  const first = activateOffer([], free, DAY);
  expect(first.result).toBe("activated");
  expect(first.wallet[0].code).toMatch(/^DEMO-/);
  expect(activateOffer(first.wallet, free, DAY).result).toBe("already_active");
  const used = redeemDemo(first.wallet, free, DAY);
  expect(used[0].redeemedOn).toBe(DAY);
  expect(activateOffer(used, free, DAY).result).toBe("already_redeemed");
});

test("paid vouchers and other providers' offers are never bought or claimed", () => {
  const paid = offers.find((o) => o.kind === "voucher")!;
  const outside = offers.find((o) => o.providerId !== "fancircle")!;
  expect(activateOffer([], paid, DAY)).toEqual({ wallet: [], result: "paid" });
  expect(activateOffer([], outside, DAY)).toEqual({ wallet: [], result: "not_native" });
});

test("a watch party offer needs the fan to be going", () => {
  expect(activateOffer([], party, DAY, false).result).toBe("needs_rsvp");
  expect(activateOffer([], party, DAY, true).result).toBe("activated");
});

test("un-saving a deal that was never activated removes it", () => {
  const saved = toggleSaved([], free.id);
  expect(saved).toHaveLength(1);
  expect(toggleSaved(saved, free.id)).toHaveLength(0);
});
