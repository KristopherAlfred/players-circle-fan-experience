import { useState, type FormEvent } from "react";
import { LockKeyhole, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { gloPhoneSchema, submitGloNewsPhone } from "@/lib/gloNewsAccess.functions";

export function GloNewsGate({ appSlug, onUnlock, onClose }: { appSlug?: string; onUnlock: () => void; onClose: () => void }) {
  const [countryCode, setCountryCode] = useState("+1");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = gloPhoneSchema.safeParse({ countryCode, phone, consent });
    if (!result.success || !/^\+[1-9][0-9]{7,14}$/.test(`${countryCode}${phone.replace(/\D/g, "")}`)) {
      setError("Enter a valid phone number and agree to receive updates.");
      return;
    }
    setError("");
    setSaving(true);
    try {
      if (appSlug) await submitGloNewsPhone({ data: { ...result.data, appSlug } });
      onUnlock();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not unlock News. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return <div className="sloane-glo-news-backdrop" role="presentation" onClick={onClose}>
    <div className="sloane-glo-news-modal" role="dialog" aria-modal="true" aria-labelledby="glo-news-title" onClick={(event) => event.stopPropagation()}>
      <Button variant="ghost" className="sloane-glo-news-close" aria-label="Close" onClick={onClose}><X size={18}/></Button>
      <span className="sloane-glo-news-lock"><LockKeyhole size={23}/></span>
      <span className="sloane-glo-news-eyebrow">LATEST NEWS &amp; EVENTS</span>
      <h2 id="glo-news-title">UNLOCK <em>ACCESS</em></h2>
      <p>Enter your phone number for access to Sloane's latest news, events, and newsletters.</p>
      <form onSubmit={submit} noValidate>
        <label htmlFor="glo-phone">YOUR PHONE NUMBER</label>
        <div className="sloane-glo-phone-row"><select aria-label="Country code" value={countryCode} onChange={(event) => setCountryCode(event.target.value)}><option value="+1">🇺🇸 +1</option><option value="+44">🇬🇧 +44</option><option value="+61">🇦🇺 +61</option><option value="+33">🇫🇷 +33</option><option value="+49">🇩🇪 +49</option><option value="+91">🇮🇳 +91</option></select><input id="glo-phone" type="tel" autoComplete="tel-national" inputMode="tel" placeholder="(555) 000-0000" maxLength={22} required value={phone} onChange={(event) => setPhone(event.target.value)} /></div>
        <label className="sloane-glo-news-consent"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)}/><span>I agree to receive SMS updates from Sloane Stephens. Message and data rates may apply.</span></label>
        {error ? <p role="alert" className="sloane-glo-news-error">{error}</p> : null}
        <Button className="sloane-glo-news-submit" type="submit" disabled={saving}>{saving ? "UNLOCKING…" : "UNLOCK ACCESS"}</Button>
      </form>
      <small>Your number is saved only when you unlock. No message is sent right now.</small>
    </div>
  </div>;
}