import { useState } from "react";
import { ArrowUpRight, CalendarDays, Check, Crown, Flame, LockKeyhole, Medal, Sparkles, Trophy, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DISCOVERY_EVENTS } from "@/lib/fancircle/eventDiscovery";
import { REWARD_MILESTONES, rewardProgress } from "@/lib/fancircle/rewards";
import { onlyHomeCircle, useHomeCircle } from "@/lib/fancircle/homeCircle";
import { DiscoveryEventDestination } from "./ReferenceEventCard";

const SAMPLE_MEMORIES = [
  { eventId: "preview-cowboys-watch-party", date: "Nov 16, 2026", caption: "The fourth-quarter roar" },
  { eventId: "preview-bulls-loop", date: "Nov 22, 2026", caption: "Buzzer-beater energy" },
  { eventId: "baylor-watch-party", date: "Nov 30, 2026", caption: "A green-and-gold game day" },
  { eventId: "sloane-stephens-tennis-clinic", date: "Dec 6, 2026", caption: "Courtside and closer to the game" },
];

const REWARD_ICONS = { "first-check-in": Sparkles, "finding-your-crew": Users, "five-games-strong": Flame, "fancircle-original": Crown };

export function ProfileEventCollection() {
  const [filter, setFilter] = useState("All");
  const [detailsOpen, setDetailsOpen] = useState(false);
  // A verified fan's collection holds their own circle's events only.
  const home = useHomeCircle();
  const mine = onlyHomeCircle(home, SAMPLE_MEMORIES.map(memory => ({ ...memory, id: memory.eventId })));
  const progress = rewardProgress(mine.length);
  const memories = mine.flatMap(memory => {
    const event = DISCOVERY_EVENTS.find(item => item.id === memory.eventId);
    return event && (filter === "All" || (filter === "Watch Parties" && event.isWatchParty) || (filter === "Players Circle" && event.kind === "premium")) ? [{ ...memory, event }] : [];
  });

  return <section className="fc-fan-journey" aria-labelledby="fc-fan-journey-title">
    <div className="fc-journey-heading"><div><p className="fc-eyebrow">YOUR FANCIRCLE STORY</p><h2 id="fc-fan-journey-title">Event Collection</h2><p>Every game day becomes part of your story.</p></div><div className="fc-journey-count"><Trophy size={18} /><strong>{progress.count}</strong><small>sample memories</small></div></div>
    <p className="fc-journey-preview"><Sparkles size={12} />Preview collection · sample attendance, not real event history</p>
    <div className="fc-journey-filters" aria-label="Filter event collection">{["All", "Watch Parties", "Players Circle"].map(label => <Button variant="ghost" key={label} aria-pressed={filter === label} className={filter === label ? "fc-active" : ""} onClick={() => setFilter(label)}>{label}</Button>)}</div>
    <div className="fc-memory-rail">
      {memories.map(memory => <DiscoveryEventDestination event={memory.event} className="fc-memory-card" key={memory.eventId}>
        <div className="fc-memory-photo"><img src={memory.event.image} alt={memory.event.title} loading="lazy" /><span><Check size={11} />SAMPLE ATTENDED</span></div>
        <div className="fc-memory-copy"><small><CalendarDays size={11} />{memory.date}</small><h3>{memory.event.title}</h3><p>{memory.caption}</p><span>{memory.event.city}<ArrowUpRight size={13} /></span></div>
      </DiscoveryEventDestination>)}
    </div>
    {!memories.length && <p className="fc-muted fc-journey-empty">No sample memories match this collection filter.</p>}

    <div className="fc-reward-progress">
      <div className="fc-reward-progress-icon"><Medal /></div>
      <div className="fc-reward-progress-copy"><p className="fc-eyebrow">NEXT COLLECTIBLE</p>{progress.next ? <><h3>{progress.next.title}</h3><p><strong>{progress.remaining} more {progress.remaining === 1 ? "event" : "events"}</strong> to preview {progress.next.reward}</p></> : <><h3>Collection complete</h3><p>Every preview milestone is unlocked.</p></>}<div className="fc-reward-progress-track" role="progressbar" aria-label="Progress to next collectible reward" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.percent}><span style={{ width: `${progress.percent}%` }} /></div><small>{progress.count} / {progress.next?.events ?? progress.count} sample events</small></div>
    </div>

    <div className="fc-reward-shelf-heading"><div><p className="fc-eyebrow">MILESTONE LOCKER</p><h3>Collect your game-day story</h3></div><Trophy size={18} /></div>
    <div className="fc-reward-grid">{REWARD_MILESTONES.map(reward => {
      const unlocked = progress.unlocked.includes(reward.id);
      const Icon = REWARD_ICONS[reward.id];
      return <article className={`fc-reward-card${unlocked ? " fc-reward-unlocked" : " fc-reward-locked"}`} key={reward.id}><div className="fc-reward-medallion"><Icon />{unlocked ? <span><Check size={10} /></span> : <span><LockKeyhole size={10} /></span>}</div><small>{reward.events} {reward.events === 1 ? "EVENT" : "EVENTS"}</small><h3>{reward.title}</h3><strong>{reward.reward}</strong><p>{reward.description}</p><span className="fc-reward-state">{unlocked ? "Preview unlocked" : "Locked preview"}</span></article>;
    })}</div>
    <Button variant="ghost" className="fc-reward-details-button" aria-expanded={detailsOpen} onClick={() => setDetailsOpen(!detailsOpen)}>{detailsOpen ? "Hide reward details" : "How the collection works"}<ArrowUpRight size={13} /></Button>
    {detailsOpen && <div className="fc-reward-details"><p>Verified event attendance becomes a permanent memory card when the company backend is connected. Collectible milestones unlock at 1, 3, 5 and 10 events.</p><p>Current memories and badges are design previews only. No points, prizes, perks or real rewards have been issued.</p></div>}
  </section>;
}
