import { useState } from "react";
import { Lock, MapPin, LoaderCircle } from "lucide-react";
import { LOCATION_PRIVATE_NOTE, locationLabel, locationProblem, turnOffLocation, turnOnLocation, useFanLocation } from "@/lib/fancircle/fanLocation";

/** Turn location on or off. Shown in the welcome questions and on the fan's own profile only. */
export function LocationControl({ compact = false }: { compact?: boolean }) {
  const location = useFanLocation();
  const [asking, setAsking] = useState(false);
  const [problem, setProblem] = useState("");
  const turnOn = async () => {
    setAsking(true); setProblem("");
    const result = await turnOnLocation();
    setAsking(false);
    if (!result.ok) setProblem(locationProblem(result.reason));
  };
  return <div className={`fc-location${compact ? " fc-location-compact" : ""}${location ? " is-on" : ""}`}>
    <div className="fc-location-state"><span className="fc-location-pin"><MapPin size={compact ? 15 : 20} aria-hidden="true" /></span>
      <div><strong>{location ? locationLabel(location) : "Location is off"}</strong><small><Lock size={10} aria-hidden="true" />{LOCATION_PRIVATE_NOTE}</small></div></div>
    {location
      ? <button type="button" className="fc-location-button" onClick={() => { turnOffLocation(); setProblem(""); }}>Turn off location</button>
      : <button type="button" className="fc-location-button is-primary" disabled={asking} onClick={turnOn}>{asking ? <><LoaderCircle size={14} className="animate-spin" aria-hidden="true" />Finding you…</> : "Turn on location"}</button>}
    {problem && <p className="fc-location-problem" role="alert">{problem}</p>}
  </div>;
}
