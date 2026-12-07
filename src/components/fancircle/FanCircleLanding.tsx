import { Link } from "@tanstack/react-router";
import { ArrowRight, ChevronRight, Compass, MessageCircle, Users, Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
import logo from "@/assets/fancircle/fancircle-logo.png.asset.json";
import fans from "@/assets/community/fans_celebrating.jpg.asset.json";

import { EventShowcase } from "./EventShowcase";
import { resetVideoIntroForEntry } from '@/lib/fancircle/videoIntroSession';
import { primeIntroVideo } from '@/lib/fancircle/introVideoPlayer';
import introVideoAsset from '@/assets/cinematic-intro/fancircle-final-intro.mp4.asset.json';
import { DISCOVERY_EVENTS } from '@/lib/fancircle/eventDiscovery';
import { ReferenceEventCard } from './ReferenceEventCard';

export function FanCircleLanding() {
  return <div className="fc-landing">
    <section className="fc-landing-copy">
      <h1><img src={logo.url} alt="FanCircle" /></h1>
      <p className="fc-landing-byline">BY PLAYERSTV</p>
      <p className="fc-landing-tag">THE FANS. THE GAME. THE CONNECTION.</p>
      <Button asChild className="fc-landing-enter"><Link to="/feed" onClick={() => { resetVideoIntroForEntry(); primeIntroVideo(introVideoAsset.url); }}>Enter FanCircle<ChevronRight size={20} /></Link></Button>
      <small>Free fan community · design preview</small>
      <div className="fc-landing-perks">{([{Icon: Users, title: "Find Your People", text: "Connect with fans like you.", to: "/circles"}, {Icon: MessageCircle, title: "Join the Conversation", text: "Talk games, teams and everything in between.", to: "/feed"}, {Icon: Compass, title: "Discover Experiences", text: "Explore events, watch parties and more.", to: "/discover"}] as const).map(({Icon,title,text,to}) => <Button asChild variant="outline" key={title}><Link to={to}><Icon /><strong>{title}</strong><span>{text}</span></Link></Button>)}</div>
      <Link to="/circles" className="fc-landing-community"><img src={fans.url} alt="Fans celebrating together" /><div><Users size={20} /><span><strong>Find your people.</strong><small>Your team. Your city. Your circle.</small></span><ArrowRight size={18} /></div></Link>
      <Button variant="outline" asChild className="fc-landing-premium"><Link to="/player-circle/experience"><Crown size={18} /><span>Player Circle Premium<small>Membership Coming Soon</small></span><ArrowRight size={18} /></Link></Button>
      <p className="fc-landing-footer">A BIGGER GAME. TOGETHER.</p>
    </section>
    <section className="fc-landing-exclusives" aria-label="Players Circle event previews"><div className="fc-rail-heading"><h2>Closer to the game.</h2><Crown size={18} /></div><div className="fc-reference-grid">{DISCOVERY_EVENTS.filter(event => ["travis-kelce-meet-and-greet", "kyrie-irving-shoe-giveaway"].includes(event.id)).map(event => <ReferenceEventCard key={event.id} event={event} />)}</div><p className="fc-demo-note">Players Circle previews · events and sponsorships not confirmed</p></section>
    <EventShowcase compact />
  </div>;
}