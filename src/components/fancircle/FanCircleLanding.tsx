import { Link } from "@tanstack/react-router";
import { ArrowRight, ChevronRight, Compass, MessageCircle, Users, Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
import logo from "@/assets/fancircle/fancircle-logo.png.asset.json";
import video from "@/assets/videos/playerstv_sizzle.mp4.asset.json";
import poster from "@/assets/videos/playerstv_sizzle_poster.jpg.asset.json";
import fans from "@/assets/community/fans_celebrating.jpg.asset.json";

import { EventShowcase } from "./EventShowcase";
import { resetVideoIntroForEntry } from '@/lib/fancircle/videoIntroSession';
import { primeIntroVideo } from '@/lib/fancircle/introVideoPlayer';
import introVideoAsset from '@/assets/cinematic-intro/fancircle-final-intro.mp4.asset.json';

export function FanCircleLanding() {
  return <div className="fc-landing">
    <div className="fc-landing-film"><video src={video.url} poster={poster.url} autoPlay muted loop playsInline aria-label="PlayersTV sports and culture" /><div /></div>
    <section className="fc-landing-copy">
      <h1><img src={logo.url} alt="FanCircle" /></h1>
      <p className="fc-landing-byline">BY PLAYERSTV</p>
      <p className="fc-landing-tag">THE FANS. THE GAME. THE CONNECTION.</p>
      <Button asChild className="fc-landing-enter"><Link to="/feed" onClick={() => { resetVideoIntroForEntry(); primeIntroVideo(introVideoAsset.url); }}>ENTER FANCIRCLE<ChevronRight size={18} /></Link></Button>
      <small>Free fan community · design preview</small>
      <div className="fc-landing-perks">{[{Icon: Users, title: "YOUR PEOPLE", text: "Find your fan circle"}, {Icon: MessageCircle, title: "YOUR VOICE", text: "Join the conversation"}, {Icon: Compass, title: "YOUR GAME", text: "Discover experiences"}].map(({Icon,title,text}) => <div key={title}><Icon /><strong>{title}</strong><span>{text}</span></div>)}</div>
      <Link to="/circles" className="fc-landing-community"><img src={fans.url} alt="Fans celebrating together" /><div><Users size={20} /><span><strong>Find your people.</strong><small>Your team. Your city. Your circle.</small></span><ArrowRight size={18} /></div></Link>
      <Button variant="outline" asChild className="fc-landing-premium"><Link to="/player-circle/experience"><Crown size={18} /><span>Player Circle Premium<small>Membership Coming Soon</small></span><ArrowRight size={18} /></Link></Button>
      <p className="fc-landing-footer">A BIGGER GAME. TOGETHER.</p>
    </section>
    <EventShowcase compact />
  </div>;
}