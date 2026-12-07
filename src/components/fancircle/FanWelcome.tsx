import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Sparkles, X } from "lucide-react";
import { DISCOVERY_CITIES } from "@/lib/fancircle/eventDiscovery";
import { EVENT_OPTIONS, SPORT_OPTIONS, onOpenInterests, saveInterests, useFanInterests } from "@/lib/fancircle/fanInterests";
import { useFanCirclePreview } from "./PreviewContext";

const STEPS = [
  { title: "What do you love to watch?", hint: "Pick as many as you like. Your feed is built around these." },
  { title: "What sounds like a good time?", hint: "We'll put these kinds of events in front of you first." },
  { title: "Where do you watch?", hint: "Your city decides which watch parties and local events lead your home screen." },
] as const;

/** First-visit questions in a glass sheet over the app: sports, kinds of events and city. Answers stay on this device and only shape what is shown. */
export function FanWelcome({ ready }: { ready: boolean }) {
  const saved = useFanInterests();
  const p = useFanCirclePreview();
  const [asked, setAsked] = useState(false);
  const [step, setStep] = useState(0);
  const [sports, setSports] = useState<string[]>([]);
  const [events, setEvents] = useState<string[]>([]);
  const [city, setCity] = useState("");
  const { watchPartyCity, setWatchPartyCity } = p;
  const start = () => { setStep(0); setSports(saved?.sports ?? []); setEvents(saved?.events ?? []); setCity(saved?.city || watchPartyCity); setAsked(true); };
  useEffect(() => onOpenInterests(start)); // re-subscribed each render so it always opens with the latest saved answers
  // A returning fan's city leads Home again without asking.
  const savedCity = saved?.city ?? "";
  useEffect(() => { if (savedCity) setWatchPartyCity(savedCity); }, [savedCity, setWatchPartyCity]);
  const first = ready && saved !== null && !saved.done;
  useEffect(() => { if (first && !asked) start(); }, [first]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!ready || !asked) return null;

  const finish = (answers: { sports: string[]; events: string[]; city: string }) => { saveInterests({ ...answers, done: true }); setAsked(false); };
  const skip = () => finish({ sports: saved?.sports ?? [], events: saved?.events ?? [], city: saved?.city ?? "" });
  const flip = (values: string[], id: string) => values.includes(id) ? values.filter(v => v !== id) : [...values, id];
  const last = step === STEPS.length - 1;
  const current = STEPS[step] ?? STEPS[0];
  const bubble = (id: string, icon: string, label: string, on: boolean, toggle: () => void) =>
    <button key={id} type="button" className={`fc-welcome-bubble${on ? " is-on" : ""}`} aria-pressed={on} onClick={toggle}><span aria-hidden="true">{icon}</span>{label}{on && <Check size={13} aria-hidden="true" />}</button>;

  return <div className="fc-welcome" role="dialog" aria-modal="true" aria-labelledby="fc-welcome-title">
    <div className="fc-welcome-sheet">
      <div className="fc-welcome-top">
        <span className="fc-welcome-mark"><Sparkles size={15} />Make it yours</span>
        <button type="button" className="fc-welcome-skip" onClick={skip} aria-label="Skip the questions"><X size={14} />Skip</button>
      </div>
      <div className="fc-welcome-dots" aria-hidden="true">{STEPS.map((_, i) => <i key={i} className={i <= step ? "is-on" : ""} />)}</div>
      <div className="fc-welcome-step" key={step}>
        <h2 id="fc-welcome-title">{current.title}</h2>
        <p>{current.hint}</p>
        <div className="fc-welcome-bubbles" role="group" aria-label={current.title}>
          {step === 0 && SPORT_OPTIONS.map(s => bubble(s.id, s.icon, s.label, sports.includes(s.id), () => setSports(v => flip(v, s.id))))}
          {step === 1 && EVENT_OPTIONS.map(o => bubble(o.id, o.icon, o.label, events.includes(o.id), () => setEvents(v => flip(v, o.id))))}
          {step === 2 && DISCOVERY_CITIES.map(name => bubble(name, "📍", name, city === name, () => setCity(name)))}
        </div>
      </div>
      <div className="fc-welcome-actions">
        {step > 0 ? <button type="button" className="fc-welcome-back" onClick={() => setStep(step - 1)}><ArrowLeft size={15} />Back</button> : <span />}
        <button type="button" className="fc-welcome-next" disabled={step === 0 && !sports.length} onClick={() => last ? finish({ sports, events, city }) : setStep(step + 1)}>{last ? "Build my feed" : "Next"}<ArrowRight size={15} /></button>
      </div>
      <small className="fc-welcome-note">{step === 0 && !sports.length ? "Pick at least one sport, or skip to see everything." : "Saved on this device only. Change it anytime in Profile."}</small>
    </div>
  </div>;
}
