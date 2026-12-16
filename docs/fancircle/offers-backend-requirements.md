# Restaurant offers: proposed backend requirements

Status: proposal only. Nothing here is applied to any database, and no provider, payment or restaurant is connected.
The fan app currently shows demo offers generated in `src/lib/fancircle/offers.ts` and keeps the wallet in session memory.

## Offer model (matches the frontend `Offer` type)
- `offer_providers`: id, name, kind (`native`, `affiliate`, `sponsor`, `loyalty`), connection status, commercial agreement reference. Groupon is one row, not the foundation.
- `offers`: id, provider_id, external_provider_offer_id, restaurant_location_id, kind (`coupon`, `voucher`, `external`), title, description, image, original_price, price, save_percent, starts_at, expires_at, quantity_total, quantity_claimed, eligibility rules, redemption_method (`qr`, `provider`), external_purchase_url, status, watch_party_id (optional).
- `restaurant_locations` link to the Google place ID already used by Where to Watch; an offer shows only for a location whose owner approved it.

## Secure coupon claims
- Claims are written only by a server function for the signed-in fan; the client never inserts a claim or sets its status.
- The server re-checks at claim time: offer active, not expired, quantity left, fan eligible (for a watch party offer: a confirmed RSVP), provider is native.
- Row-level security: a fan reads only their own claims; restaurant staff read claims for their own locations; nobody updates a claim from the client.

## Duplicate claim prevention
- Unique constraint on (offer_id, fan_id) for single-claim offers.
- Quantity is decremented in the same transaction as the insert (row lock or atomic `update ... where quantity_claimed < quantity_total`), so two requests cannot take the last coupon.
- Claim requests carry an idempotency key so a retried tap returns the first result.

## Single-use QR redemption
- The QR carries a short-lived, signed, opaque token (rotated about every 60 seconds), never the claim ID or fan details.
- Redemption is a server call made by an authorised restaurant device: verify signature and expiry, then `update claims set redeemed_at = now() where id = ? and redeemed_at is null` and check exactly one row changed.
- Every attempt (success, replay, expired, wrong location) is written to a redemption log.

## Restaurant permissions
- Roles live in a separate roles table (never on the profile): `restaurant_owner`, `restaurant_staff`, scoped to location IDs.
- Owners create and pause offers for their locations; staff can only redeem. FanCircle admins approve an offer before it is public.
- Watch party offers need the venue's approval of the party first; reservation, RSVP and coupon claim remain three separate records linked by IDs.

## External and paid offers
- External offers (Groupon and other affiliates) only link out through an approved, tracked URL; purchase and redemption stay with the provider. No scraping; data arrives through the provider's official API or feed after commercial approval.
- Paid native vouchers need an approved payment provider, server-side order creation, verified payment webhooks before a voucher is issued, and refund handling. Not built.

## Promotional analytics
- Events: offer_impression, offer_view, offer_save, offer_claim, offer_external_click, offer_redeem, each with offer, provider, location, city and (when present) watch party and game.
- Reports per restaurant and provider: views, claim rate, redemption rate, time to redeem, savings given.
- Location is used at city level unless the fan has shared precise location; analytics never expose an individual fan to a restaurant.

## Not to be done without explicit approval
Applying migrations, connecting Groupon or any provider API, taking payments, or publishing.
