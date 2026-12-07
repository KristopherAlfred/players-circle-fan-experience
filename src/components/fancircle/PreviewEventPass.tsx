import { useEffect, useState } from "react";
import { Download, ShieldCheck, Ticket, Wallet, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatEventDate, type DiscoveryEvent } from "@/lib/fancircle/eventDiscovery";
import { previewPassPayload } from "@/lib/fancircle/eventPasses";

export function PreviewEventPass({ event, initiallyOpen = false }: { event: DiscoveryEvent; initiallyOpen?: boolean }) {
  const [open, setOpen] = useState(initiallyOpen);
  const [wallet, setWallet] = useState(false);
  const [qr, setQr] = useState("");
  const [qrError, setQrError] = useState(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setQr("");
    setQrError(false);
    void import("qrcode").then(QRCode => QRCode.toDataURL(previewPassPayload(event.id), { width: 320, margin: 2, errorCorrectionLevel: "M" })).then(url => { if (active) setQr(url); }).catch(() => { if (active) setQrError(true); });
    return () => { active = false; };
  }, [open, event.id]);

  return <>
    <Button variant="outline" className="fc-preview-pass-trigger" onClick={() => { setWallet(false); setOpen(true); }}><Ticket size={17} />View event pass<Wallet size={16} /></Button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="fc-app fc-event-pass-dialog">
        <DialogHeader><p className="fc-eyebrow">{wallet ? "APPLE WALLET · DESIGN PREVIEW" : "YOUR GAME-DAY PASS"}</p><DialogTitle>{wallet ? "Your pass, at a glance." : "You’re on the list."}</DialogTitle><DialogDescription>RSVP preview saved for this session · not valid for entry</DialogDescription></DialogHeader>
        <div className={`fc-event-pass-ticket${wallet ? " fc-event-pass-wallet-view" : ""}`}>
          <div className="fc-event-pass-cover"><img src={event.image} alt="" /><div className="fc-event-pass-cover-shade" /><span><Ticket size={15} />FANCIRCLE</span><small>PREVIEW PASS</small><h2>{event.title}</h2></div>
          <div className="fc-event-pass-facts"><div><small>LOCATION</small><strong>{event.city}</strong></div><div><small>WHEN · SAMPLE</small><strong>{formatEventDate(event.date, true)}</strong>{event.time && <span>{event.time}</span>}</div></div>
          <div className="fc-event-pass-perforation" aria-hidden="true" />
          <div className="fc-event-pass-paper">
          <div className="fc-event-pass-qr" aria-live="polite">{qr ? <img src={qr} alt={`Preview QR code for ${event.title}`} /> : <span>{qrError ? "QR unavailable · your preview plan is still saved" : "Generating preview QR…"}</span>}</div>
          <div className="fc-event-pass-details"><span><ShieldCheck size={14} />Sample QR · not valid for entry</span></div>
          <p className="fc-event-pass-code">PASS ID · PREVIEW-{event.id.toUpperCase()}</p>
          </div>
        </div>
        {wallet ? <><div className="fc-wallet-pending" role="status"><Wallet size={20} /><div><strong>Apple Wallet isn’t connected yet</strong><p>Adding a real pass requires a verified registration and the company’s Apple pass-signing certificate. This preview cannot be added to Wallet.</p></div></div><Button variant="outline" onClick={() => setWallet(false)}><ArrowLeft size={15} />Back to event pass</Button></> : <><Button variant="outline" className="fc-wallet-preview-button" onClick={() => setWallet(true)}><Wallet size={19} /><span>Apple Wallet<small>Preview · setup pending</small></span></Button>{qr && <Button variant="ghost" asChild><a href={qr} download={`fancircle-preview-${event.id}.png`}><Download size={15} />Save sample QR</a></Button>}<p className="fc-event-pass-disclaimer">No ticket or reservation has been issued. This QR holds a sample event reference only.</p></>}
      </DialogContent>
    </Dialog>
  </>;
}
