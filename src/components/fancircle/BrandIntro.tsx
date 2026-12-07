import { useEffect, useState, useRef } from "react";
import { SkipForward } from "lucide-react";
import { Button } from "@/components/ui/button";
import fanLogo from "@/assets/fancircle/fancircle-logo.png.asset.json";
import playersLogo from "@/assets/playerscircle-upload-logo.png.asset.json";

import fanSymbol from "@/assets/brand-intro/fancircle-red-symbol.png.asset.json";
import playersSymbol from "@/assets/brand-intro/playerscircle-red-symbol.png.asset.json";

const artwork = {
  fan: { symbol: fanSymbol.url, url: fanLogo.url, name: "FanCircle", height: 503, x: 804, y: 58, width: 243, markHeight: 390 },
  players: { symbol: playersSymbol.url, url: playersLogo.url, name: "PlayersCircle", height: 376, x: 1086, y: 43, width: 182, markHeight: 292 },
};

/** Animate slices of the official raster, never recreate its type or red artwork. */
export function BrandIntro({ brand = "fan", onComplete }: { brand?: "fan" | "players"; onComplete: () => void }) {
  const logo = artwork[brand];
  const completeRef = useRef(onComplete);
  completeRef.current = onComplete;
  const [ready, setReady] = useState(false);
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const image = new Image();
    image.onload = () => setReady(true);
    image.onerror = () => completeRef.current();
    image.src = logo.url;
    if (image.complete && image.naturalWidth > 0) setReady(true);
    return () => { image.onload = null; image.onerror = null; };
  }, [logo.url]);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(media.matches);
    sync(); media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  useEffect(() => {
    if (!ready) return;
    const timeout = window.setTimeout(() => completeRef.current(), reduced ? 650 : 2500);
    return () => window.clearTimeout(timeout);
  }, [ready, reduced]);
  return <div className={`brand-intro brand-intro-${brand}${ready ? " brand-intro-running" : ""}${reduced ? " brand-intro-reduced" : ""}`} role="region" aria-label={`${logo.name} intro`}>
    <div className="brand-intro-scene" aria-hidden="true">
      <div className="brand-intro-trail"><svg viewBox="0 0 200 200"><circle className="brand-ring-outer" cx="100" cy="100" r="84" /><circle className="brand-ring-middle" cx="100" cy="100" r="79" /><circle className="brand-ring-core" cx="100" cy="100" r="76" /><circle className="brand-ring-inner" cx="100" cy="100" r="72" /></svg></div>
      <div className="brand-intro-ghost brand-intro-ghost-one"><img src={logo.symbol} alt="" /></div>
      <div className="brand-intro-ghost brand-intro-ghost-two"><img src={logo.symbol} alt="" /></div>
      <div className="brand-intro-symbol"><div className="brand-intro-symbol-art">
        <img src={logo.symbol} alt="" className="brand-intro-c" />
        <img src={logo.symbol} alt="" className="brand-intro-complete-symbol" />
      </div></div>
      <img className="brand-intro-type brand-intro-type-left" src={logo.url} alt="" />
      <img className="brand-intro-type brand-intro-type-right" src={logo.url} alt="" />
      <div className="brand-intro-impact" />
      <img className="brand-intro-final" src={logo.url} alt="" onLoad={() => setReady(true)} onError={onComplete} />
    </div>
    <Button variant="ghost" size="sm" className="brand-intro-skip" onClick={onComplete}><SkipForward size={14} />Skip intro</Button>
    <span className="sr-only">{logo.name}</span>
  </div>;
}