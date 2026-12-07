import { useEffect, useState } from "react";
import { CalendarDays, Download, MapPin, QrCode, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatEventDate, type DiscoveryEvent } from "@/lib/fancircle/eventDiscovery";
import { previewPassPayload } from "@/lib/fancircle/eventPasses";

export function PreviewEventPass({ event }: { event: DiscoveryEvent }) {
  const [open, setOpen] = useState(false);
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
    <Button variant="outline" className="fc-preview-pass-trigger" onClick={() => setOpen(true)}><QrCode size={16} />View QR pass preview</Button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="fc-app fc-event-pass-dialog">
        <DialogHeader><p className="fc-eyebrow">FANCIRCLE · EVENT PASS</p><DialogTitle>{event.title}</DialogTitle><DialogDescription>Scannable design preview · not valid for entry</DialogDescription></DialogHeader>
        <div className="fc-event-pass-paper">
          <div className="fc-event-pass-qr" aria-live="polite">{qr ? <img src={qr} alt={`Preview QR code for ${event.title}`} /> : <span>{qrError ? "QR unavailable · your preview plan is still saved" : "Generating preview QR…"}</span>}</div>
          <div className="fc-event-pass-details"><span><CalendarDays size={14} />{formatEventDate(event.date, true)}{event.time ? ` · ${event.time}` : ""}</span><span><MapPin size={14} />{event.city}</span><span><ShieldCheck size={14} />Preview attendee · no verified registration</span></div>
          <p className="fc-event-pass-code">PASS ID · PREVIEW-{event.id.toUpperCase()}</p>
        </div>
        <p className="fc-event-pass-disclaimer">This QR contains only a preview event reference. It is not a ticket, proof of purchase, reservation or admission credential.</p>
        {qr && <Button variant="outline" asChild><a href={qr} download={`fancircle-preview-${event.id}.png`}><Download size={15} />Save QR preview</a></Button>}
      </DialogContent>
    </Dialog>
  </>;
}
