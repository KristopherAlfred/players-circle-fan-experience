import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, BadgeCheck, Bookmark, BookmarkCheck, CalendarClock, Check, ExternalLink, History, Info, MapPin, QrCode, ShieldCheck, Tag, Ticket, Wallet, Zap } from "lucide-react";
import { localDay } from "@/lib/fancircle/discoverHome";
import { ACTIVATE_MESSAGE, KIND_LABEL, OFFER_PROVIDERS, STATE_LABEL, WALLET_TABS, demoOffers, expiresLabel, money, offerSavings, offerState, parseOfferId, partyOffer, walletView, type DealSummary, type Offer, type WalletEntry, type WalletTab } from "@/lib/fancircle/offers";
import { anyWatchPartyById } from "@/lib/fancircle/teamMedia";
import { getVenue } from "@/lib/fancircle/venues.functions";
import { useFanCirclePreview } from "./PreviewContext";

/** Today's date on the fan's device; empty until the page is running in the browser. */
export function useToday(): string { const [today, setToday] = useState(""); useEffect(() => { setToday(localDay(new Date())); }, []); return today; }

export function ProviderBadge({ offer }: { offer: Pick<Offer, "providerId"> }) {
  return <span className={`fc-dl-prov is-${offer.providerId}`}>{offer.providerId === "groupon" && <b aria-hidden="true">G</b>}{OFFER_PROVIDERS[offer.providerId].label}</span>;
}
/** The small deal markers on a restaurant card. Nothing is drawn for a place without usable deals. */
export function DealChips({ summary }: { summary: DealSummary | undefined }) {
  if (!summary?.count) return null;
  return <span className="fc-dl-chips">
    <b className="is-save">Save up to {summary.maxSave}%</b>
    <b>{summary.count} {summary.count === 1 ? "deal" : "deals"}</b>
    {summary.gameDay && <b>Game Day Special</b>}
    {summary.exclusive && <b className="is-fancircle">FanCircle Exclusive</b>}
    {summary.groupon && <b className="is-groupon">Groupon Deal</b>}
    <i>Demo</i>
  </span>;
}
function Price({ offer }: { offer: Offer }) {
  return <span className="fc-dl-price">{offer.price !== null ? <><strong>{money(offer.price)}</strong>{offer.originalPrice !== null && <s>{money(offer.originalPrice)}</s>}</> : <strong>{offer.savePercent}% off</strong>}<b>Save {offer.savePercent}%</b></span>;
}
/** One offer in a list: picture, provider, prices, expiry and whether it can still be used. */
export function OfferCard({ offer, today, compact }: { offer: Offer; today: string; compact?: boolean }) {
  const state = offerState(offer, today);
  return <Link to="/deals/$offerId" params={{ offerId: offer.id }} className={`fc-dl-card${compact ? " is-compact" : ""}${state === "available" ? "" : " is-off"}`}>
    <span className="fc-dl-shot"><img src={offer.image} alt="" loading="lazy" draggable={false} /><ProviderBadge offer={offer} /><i>Demo</i></span>
    <span className="fc-dl-copy">
      {compact && <small>{offer.venueName}</small>}
      <strong>{offer.title}</strong>
      {!compact && <span>{offer.description}</span>}
      <Price offer={offer} />
      <em>{state === "available" ? `${KIND_LABEL[offer.kind]} · ends ${expiresLabel(offer.expires)}` : state === "expired" ? `Expired ${expiresLabel(offer.expires)}` : "Sold out"}</em>
    </span>
  </Link>;
}

function DemoQr({ code }: { code: string }) {
  const [qr, setQr] = useState(""), [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true; setQr(""); setFailed(false);
    void import("qrcode").then(QRCode => QRCode.toDataURL(`FANCIRCLE-DEMO-NOT-REDEEMABLE:${code}`, { width: 320, margin: 2, errorCorrectionLevel: "M" })).then(url => { if (active) setQr(url); }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [code]);
  return <div className="fc-dl-qr" aria-live="polite">{qr ? <img src={qr} alt={`Demo QR code ${code}`} /> : <span>{failed ? "QR unavailable" : "Making your demo code…"}</span>}<strong>{code}</strong><small><ShieldCheck size={12} aria-hidden="true" />Demo code · no restaurant can redeem it</small></div>;
}

function Shell({ children }: { children: ReactNode }) { return <section className="fc-disc fc-dl">{children}</section>; }
function Missing({ title, text }: { title: string; text: string }) {
  return <Shell><div className="fc-disc-none"><Tag size={22} aria-hidden="true" /><h2>{title}</h2><p>{text}</p><Link to="/where-to-watch" className="fc-disc-cta">Back to Where to Watch</Link></div></Shell>;
}

export function DealPage({ id }: { id: string }) {
  const p = useFanCirclePreview(), today = useToday(), ref = parseOfferId(id), load = useServerFn(getVenue);
  const kept = p.wallet.find(e => e.offer.id === id);
  const venueId = ref?.kind === "venue" ? ref.venueId : "";
  const q = useQuery({ queryKey: ["where-to-watch-venue", venueId], queryFn: () => load({ data: { id: venueId } }), staleTime: 60 * 60_000, retry: false, enabled: !!venueId && !kept });
  const [external, setExternal] = useState(false);
  if (!ref) return <Missing title="Deal not found" text="This deal link isn't valid." />;
  if (!today || (ref.kind === "venue" && !kept && q.isPending)) return <Shell><div className="fc-dl-loading" role="status"><span /><span /><span /><p>Loading deal…</p></div></Shell>;
  const party = ref.kind === "party" ? anyWatchPartyById(ref.partyId) : undefined;
  const offer = kept?.offer ?? (ref.kind === "party" ? (party ? partyOffer(party, today) : null) : q.data?.ok ? demoOffers(q.data.venue, today).find(o => o.templateId === ref.templateId) ?? null : null);
  if (!offer) return <Missing title="Deal unavailable" text="This deal isn't offered any more, or the restaurant couldn't be loaded." />;
  const provider = OFFER_PROVIDERS[offer.providerId], state = offerState(offer, today), going = !offer.partyId || p.eventRsvps[offer.partyId] === "going";
  const active = !!kept?.code && !kept.redeemedOn, used = !!kept?.redeemedOn;
  return <Shell>
    <div className="fc-dl-hero"><img src={offer.image} alt="" />
      <span className="fc-dl-hero-tags"><ProviderBadge offer={offer} /><span className="fc-dl-kind">{KIND_LABEL[offer.kind]}</span></span>
      <div className="fc-dl-hero-plate">
        <div className="fc-dl-venue"><span aria-hidden="true">{offer.venueName.trim().charAt(0).toUpperCase()}</span><div><strong>{offer.venueName}</strong>
          {offer.partyId ? <Link to="/watch-parties/$id" params={{ id: offer.partyId }}>Watch party offer<ArrowRight size={11} aria-hidden="true" /></Link> : <Link to="/where-to-watch/$placeId" params={{ placeId: offer.venueId }} search={{ tab: "deals" }}>View restaurant<ArrowRight size={11} aria-hidden="true" /></Link>}</div></div>
        <h1>{offer.title}</h1><p>{offer.description}</p>
        <Price offer={offer} />
      </div>
    </div>
    <p className="fc-dl-demo"><Info size={13} aria-hidden="true" />Demo offer. {offer.venueName} has not agreed to this promotion{provider.native ? "" : `, and ${provider.name} is not connected`}. Nothing can be bought or redeemed.</p>
    <div className="fc-dl-facts">
      <span><CalendarClock size={14} aria-hidden="true" /><small>{state === "expired" ? "Expired" : "Valid through"}</small><strong>{expiresLabel(offer.expires)}</strong></span>
      <span className={state === "available" ? "is-ok" : "is-off"}><BadgeCheck size={14} aria-hidden="true" /><small>Availability</small><strong>{STATE_LABEL[state]}</strong></span>
      <span><Tag size={14} aria-hidden="true" /><small>You save</small><strong>{offerSavings(offer) ? `${money(offerSavings(offer))} · ${offer.savePercent}%` : `${offer.savePercent}%`}</strong></span>
    </div>
    <div className="fc-dl-actions">
      {used ? <p className="fc-dl-status"><Check size={15} aria-hidden="true" />Used on {expiresLabel(kept.redeemedOn ?? today)} · demo</p>
        : active ? <><p className="fc-dl-status is-ok"><Check size={15} aria-hidden="true" />Active coupon · demo</p><Link to="/my-deals" search={{ tab: "Active" }} className="fc-disc-cta is-red"><QrCode size={15} aria-hidden="true" />Open in My Deals &amp; Rewards</Link></>
        : provider.native && offer.kind === "coupon" ? <button type="button" className="fc-disc-cta is-red" disabled={state !== "available" || !going} onClick={() => p.setNotice(ACTIVATE_MESSAGE[p.activateDeal(offer, today, going)])}><Zap size={15} aria-hidden="true" />{state !== "available" ? STATE_LABEL[state] : going ? "Activate Deal" : "RSVP to the watch party to activate"}</button>
        : provider.native ? <button type="button" className="fc-disc-cta" disabled><Ticket size={15} aria-hidden="true" />Buy voucher · not available yet</button>
        : <button type="button" className="fc-disc-cta is-red" disabled={state !== "available"} aria-expanded={external} onClick={() => setExternal(true)}><ExternalLink size={15} aria-hidden="true" />{state === "available" ? "View Offer" : STATE_LABEL[state]}</button>}
      <button type="button" className="fc-disc-cta" aria-pressed={!!kept?.saved} onClick={() => p.saveDeal(offer)}>{kept?.saved ? <BookmarkCheck size={15} aria-hidden="true" /> : <Bookmark size={15} aria-hidden="true" />}{kept?.saved ? "Saved" : "Save Deal"}</button>
    </div>
    {external && <p className="fc-dl-demo" role="status"><ExternalLink size={13} aria-hidden="true" />{provider.name} isn't connected yet, so there is no offer page to open and nothing was bought. Once approved, this button will open the offer with {provider.name}.</p>}
    {provider.native && offer.kind === "voucher" && <p className="fc-dl-demo"><Info size={13} aria-hidden="true" />Paid vouchers need approved payments. No card is asked for and nothing is charged.</p>}
    {[["Eligibility", offer.eligibility], ["How to redeem", offer.redemption], ["Terms & conditions", offer.terms]].map(([title, lines]) => <div className="fc-w2w-panel" key={title as string}><h2>{title as string}</h2><ul className="fc-dl-lines">{(lines as string[]).map(line => <li key={line}>{line}</li>)}</ul></div>)}
  </Shell>;
}

function WalletCard({ entry, today, tab }: { entry: WalletEntry; today: string; tab: WalletTab }) {
  const p = useFanCirclePreview(), { offer } = entry, [open, setOpen] = useState(false);
  const status = entry.redeemedOn ? "Redeemed" : offerState(offer, today) === "expired" ? "Expired" : entry.code ? "Active" : "Saved";
  return <article className={`fc-dl-pass is-${status.toLowerCase()}`}>
    <Link to="/deals/$offerId" params={{ offerId: offer.id }} className="fc-dl-pass-top">
      <span className="fc-dl-pass-mark" aria-hidden="true">{offer.venueName.trim().charAt(0).toUpperCase()}</span>
      <span><small>{offer.venueName}</small><strong>{offer.title}</strong><em>{offer.price !== null && offer.originalPrice !== null ? `${money(offer.price)} for ${money(offer.originalPrice)} · ` : ""}{offer.savePercent}% off</em></span>
      <img src={offer.image} alt="" loading="lazy" />
    </Link>
    <div className="fc-dl-pass-foot"><ProviderBadge offer={offer} /><span>{entry.redeemedOn ? `Used ${expiresLabel(entry.redeemedOn)}` : `${status === "Expired" ? "Ended" : "Ends"} ${expiresLabel(offer.expires)}`}</span><b>{status} · demo</b></div>
    {tab === "Active" && entry.code && <>
      <button type="button" className="fc-disc-cta" aria-expanded={open} onClick={() => setOpen(v => !v)}><QrCode size={14} aria-hidden="true" />{open ? "Hide QR code" : "Show QR code"}</button>
      {open && <><DemoQr code={entry.code} /><button type="button" className="fc-disc-cta" onClick={() => { p.redeemDeal(offer.id, today); p.setNotice("Marked as used in this demo. No restaurant scanned it."); }}><Check size={14} aria-hidden="true" />Mark as used · demo</button></>}
    </>}
    {tab === "Saved" && <button type="button" className="fc-disc-cta" onClick={() => p.saveDeal(offer)}>Remove</button>}
  </article>;
}
const EMPTY: Record<WalletTab, string> = {
  Saved: "No saved deals yet. Tap Save Deal on any offer to keep it here.", Active: "No active coupons. Activate a FanCircle coupon and its QR code appears here.",
  Vouchers: "No vouchers. Buying vouchers isn't available yet, and nothing is charged in this preview.", Redeemed: "Nothing redeemed yet.", Expired: "No expired offers.", History: "No activity yet. Activating or using a coupon is recorded here.",
};
export function MyDealsPage({ tab, onTab }: { tab: WalletTab; onTab: (tab: WalletTab) => void }) {
  const p = useFanCirclePreview(), today = useToday();
  const view = walletView(p.wallet, today || "0000-00-00");
  const lists: Record<Exclude<WalletTab, "History">, WalletEntry[]> = { Saved: view.saved, Active: view.active, Vouchers: view.purchased, Redeemed: view.redeemed, Expired: view.expired };
  const count = (name: WalletTab) => name === "History" ? view.history.length : lists[name].length;
  return <Shell>
    <header className="fc-disc-head"><h1>My Deals <i>&amp; Rewards</i></h1><p>Your saved deals and coupons in one wallet.</p></header>
    <div className="fc-dl-total"><Wallet size={20} aria-hidden="true" /><div><small>Total potential savings</small><strong>{money(view.potentialSavings)}</strong><em>From saved and active deals with a listed price · demo offers</em></div></div>
    <div className="fc-dl-tiles"><span><strong>{view.active.length}</strong>Active coupons</span><span><strong>{view.saved.length}</strong>Saved deals</span><span><strong>{view.redeemed.length}</strong>Redeemed</span></div>
    <div className="fc-disc-cats" role="tablist" aria-label="My deals">{WALLET_TABS.map(name => <button key={name} type="button" role="tab" aria-selected={tab === name} className={tab === name ? "is-on" : ""} onClick={() => onTab(name)}>{name === "History" && <History size={13} aria-hidden="true" />}{name === "Vouchers" ? "Purchased Vouchers" : name === "History" ? "Redemption History" : name}{count(name) > 0 && <b>{count(name)}</b>}</button>)}</div>
    <div className="fc-dl-wallet" role="tabpanel" aria-label={tab}>
      {!today ? <div className="fc-dl-loading" role="status"><span /><span /><p>Loading your wallet…</p></div>
        : tab === "History" ? (view.history.length ? <ul className="fc-dl-history">{view.history.map(h => <li key={h.id}><span className={h.what === "Redeemed" ? "is-used" : ""}>{h.what === "Redeemed" ? <Check size={13} aria-hidden="true" /> : <Zap size={13} aria-hidden="true" />}</span><div><strong>{h.what} · {h.title}</strong><small>{h.venue} · {expiresLabel(h.on)} · demo</small></div></li>)}</ul> : <p className="fc-disc-quiet">{EMPTY.History}</p>)
        : lists[tab].length ? lists[tab].map(entry => <WalletCard key={entry.offer.id} entry={entry} today={today} tab={tab} />) : <p className="fc-disc-quiet">{EMPTY[tab]}</p>}
    </div>
    <Link to="/where-to-watch" search={{ deals: "Deals Available" }} className="fc-disc-cta is-red fc-dl-find"><MapPin size={14} aria-hidden="true" />Find deals near you</Link>
    <p className="fc-disc-foot">This wallet lasts for this visit only. Every offer is a demo: no restaurant or provider has agreed to it, QR codes can't be redeemed and nothing is charged.</p>
  </Shell>;
}

/** The watch party's restaurant offer, on the party page and its RSVP confirmation. Claiming it is separate from the RSVP. */
export function PartyOffer({ party, going }: { party: { id: string; title: string; venue: string }; going: boolean }) {
  const p = useFanCirclePreview(), today = useToday(), offer = partyOffer(party, today);
  if (!offer) return null;
  const kept = p.wallet.find(e => e.offer.id === offer.id);
  return <div className="fc-dl fc-dl-party">
    <Link to="/deals/$offerId" params={{ offerId: offer.id }}><img src={offer.image} alt="" loading="lazy" /><span><small>Watch party offer · demo</small><strong>{offer.title}</strong><em>At {party.venue} · for fans who are going</em></span></Link>
    {kept?.code ? <Link to="/my-deals" search={{ tab: "Active" }} className="fc-disc-cta"><Check size={14} aria-hidden="true" />{kept.redeemedOn ? "Used · demo" : "In My Deals & Rewards"}</Link>
      : <button type="button" className="fc-disc-cta is-red" disabled={!going} onClick={() => p.setNotice(ACTIVATE_MESSAGE[p.activateDeal(offer, today, going)])}><Zap size={14} aria-hidden="true" />{going ? "Activate Deal" : "RSVP first to activate"}</button>}
  </div>;
}
