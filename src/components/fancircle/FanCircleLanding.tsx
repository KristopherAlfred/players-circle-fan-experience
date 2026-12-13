import { useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ChevronRight, Compass, MessageCircle, Users, Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
import logo from "@/assets/fancircle/fancircle-logo-white.png.asset.json";
import { EventMarquee } from "./EventMarquee";

import { EventShowcase } from "./EventShowcase";
import { resetVideoIntroForEntry } from '@/lib/fancircle/videoIntroSession';
import { primeIntroVideo, warmIntroVideo } from '@/lib/fancircle/introVideoPlayer';
import introVideoAsset from '@/assets/cinematic-intro/fancircle-final-intro.mp4.asset.json';
import { DISCOVERY_EVENTS } from '@/lib/fancircle/eventDiscovery';

export function FanCircleLanding({ tagline = '' }: { tagline?: string }) {
  useEffect(() => { warmIntroVideo(introVideoAsset.url); }, []);
  return <div className="fc-landing">
    <section className="fc-landing-copy">
      <h1><img src={logo.url} alt="FanCircle" /></h1>
      <p className="fc-landing-byline">BY PLAYERSTV</p>
      <p className="fc-landing-tag">{tagline}</p>
      <Button asChild className="fc-landing-enter"><Link to="/feed" onClick={() => { resetVideoIntroForEntry(); primeIntroVideo(introVideoAsset.url); }}>Enter FanCircle<ChevronRight size={20} /></Link></Button>
      <small>Free fan community · design preview</small>
      <div className="fc-landing-perks">{([{Icon: Users, title: "Your People", text: "Fans like you", to: "/circles"}, {Icon: MessageCircle, title: "Conversation", text: "Talk the game", to: "/feed"}, {Icon: Compass, title: "Experiences", text: "Events & more", to: "/discover"}] as const).map(({Icon,title,text,to}) => <Button asChild variant="outline" key={title}><Link to={to}><Icon /><strong>{title}</strong><span>{text}</span></Link></Button>)}</div>
      <section className="fc-landing-rail"><EventMarquee label="Fan events" direction="left" events={DISCOVERY_EVENTS.filter(event => event.kind === "community")} /></section><section className="fc-landing-rail"><EventMarquee label="Sponsored events" direction="right" events={DISCOVERY_EVENTS.filter(event => event.kind === "premium")} /></section><div className="fc-landing-community"><Link to="/circles" className="fc-landing-community-cta"><Users size={20} /><span><strong>Find your people.</strong><small>Your team. Your city. Your circle.</small></span><ArrowRight size={18} /></Link></div>
      <Button variant="outline" asChild className="fc-landing-premium"><Link to="/player-circle/experience"><Crown size={18} /><span>Player Circle Premium<small>Membership Coming Soon</small></span><ArrowRight size={18} /></Link></Button>
      <p className="fc-landing-footer">A BIGGER GAME. TOGETHER.</p>
    </section>
    <EventShowcase compact />
  </div>;
}