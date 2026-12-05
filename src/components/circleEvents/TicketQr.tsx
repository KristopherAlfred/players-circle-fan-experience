import { useEffect, useState } from "react";
import QRCode from "qrcode";

/** QR for a ticket code; staff scan or type the code at the door. */
export function TicketQr({ code }: { code: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => { QRCode.toDataURL(code, { margin: 1, width: 240, color: { dark: "#000000", light: "#ffffff" } }).then(setSrc); }, [code]);
  return src ? <img src={src} alt={`Ticket code ${code}`} width={180} height={180} className="rounded-xl" /> : <div style={{ width: 180, height: 180 }} />;
}
