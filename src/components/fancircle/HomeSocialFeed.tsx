import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { seededRandom, shuffled } from "@/lib/fancircle/shuffle";
import { Link } from "@tanstack/react-router";
import { MapPin, Play, Utensils, ArrowUpRight, CalendarDays, Radio, SlidersHorizontal, Swords, Timer, Check } from "lucide-react";
import { SAMPLE_FAN_POSTS, SAMPLE_RESTAURANTS } from "@/lib/fancircle/watchParties";
import { anyWatchPartyById, postsForTeamIds, type SocialPostPreview } from "@/lib/fancircle/teamMedia";
import { DISCOVERY_EVENTS, formatEventDate, watchPartyDiscoveryEvent, type DiscoveryEvent } from "@/lib/fancircle/eventDiscovery";
import { NO_INTERESTS, SPORT_OPTIONS, backSide, countdownLabel, eventFits, eventStart, feedClipSports, feedLeagues, likesSport, mixFeed, openInterests, pickRivalry, rivalrySides, subscribeRivalry, useFanInterests, wantsRestaurants } from "@/lib/fancircle/fanInterests";
import { dayKey } from "@/lib/fancircle/highlightFeed";
import type { ScoreGame } from "@/lib/fancircle/scores";
import { useFanCirclePreview } from "./PreviewContext";
import { FeedVideo } from "./FeedVideo";
import { PostActions } from "./PostEngagement";
import { teamById } from "@/lib/fancircle/teamCatalog";
import { HighlightPostCard, useFeedHighlights } from "./TeamHighlightPosts";
import { LiveGameCard, useScores } from "./TeamLiveGame";
import { DiscoveryEventDestination, ReferenceEventCard } from "./ReferenceEventCard";

type FeedItem = { key: string; node: ReactNode };
const SAMPLE_TEAMS = ["team-baylor-bears", "team-dallas-cowboys"];
const place = <T,>(list: T[], index: number, item: T) => { list.splice(Math.min(index, list.length), 0, item); };

/** Social-style home feed built around the fan's interests, with a little outside them for discovery. Posts, venues and event dates are illustrative samples; scores and highlights are real. */
export function HomeSocialFeed() {
  const p = useFanCirclePreview();
  const saved = useFanInterests();
  const interests = saved ?? NO_INTERESTS;
  const { mine: myLeagues, extra: otherLeagues } = useMemo(() => feedLeagues(interests), [interests]);
  // A new order on every visit, like a social feed; the seed and clock are drawn in the browser so the first paint matches the server.
  const [seed, setSeed] = useState(0);
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setSeed(1 + Math.floor(Math.random() * 2147483646)); setNow(new Date()); const t = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(t); }, []);

  // Teams the fan follows always count; the two sample teams only when their sport is one the fan picked.
  const feedTeams = [...new Set([...p.followedTeams, ...SAMPLE_TEAMS.filter(id => likesSport(interests, teamById(id)?.league))])];
  const highlights = useFeedHighlights(feedTeams, myLeagues, otherLeagues, feedClipSports(interests), saved !== null);
  const games = useScores();

  const items = useMemo(() => {
    const random = seed ? seededRandom(seed) : null;
    const mixUp = <T,>(list: T[]) => random ? shuffled(list, random) : list;
    const fits = (post: SocialPostPreview) => !post.teamId || p.followedTeams.includes(post.teamId) || likesSport(interests, teamById(post.teamId)?.league);
    const allPosts = [...SAMPLE_FAN_POSTS, ...postsForTeamIds([...new Set([...feedTeams, ...SAMPLE_TEAMS])])].filter((post, i, all) => all.findIndex(x => x.id === post.id) === i);
    const asPost = (post: SocialPostPreview): FeedItem => ({ key: post.id, node: <SocialPost post={post} /> });
    const asEvent = (event: DiscoveryEvent, fresh: boolean): FeedItem => ({ key: `event-${event.id}`, node: <EventPost event={event} fresh={fresh} /> });
    const upcoming = DISCOVERY_EVENTS.filter(event => !p.eventRsvps[event.id] && (!now || countdownLabel(event.date, event.time, now) !== null));
    const zip = (...lists: FeedItem[][]) => Array.from({ length: Math.max(0, ...lists.map(l => l.length)) }, (_, i) => lists.flatMap(l => l[i] ? [l[i] as FeedItem] : [])).flat();

    const mine = zip(
      (highlights?.mine ?? []).map(h => ({ key: h.key, node: <HighlightPostCard post={h} /> })),
      mixUp(allPosts.filter(fits)).map(asPost),
      mixUp(upcoming.filter(event => eventFits(interests, event))).slice(0, 5).map(event => asEvent(event, false)),
    );
    const extra = zip(
      (highlights?.extra ?? []).map(h => ({ key: h.key, node: <Fresh><HighlightPostCard post={h} /></Fresh> })),
      mixUp(upcoming.filter(event => !eventFits(interests, event))).slice(0, 3).map(event => asEvent(event, true)),
      mixUp(allPosts.filter(post => !fits(post))).map(post => ({ key: post.id, node: <Fresh><SocialPost post={post} /></Fresh> })),
    );
    const feed = mixFeed(mine, extra);

    // Restaurant spotlights every few posts for fans who asked for them, one otherwise.
    mixUp(SAMPLE_RESTAURANTS).slice(0, wantsRestaurants(interests) ? 3 : 1).forEach((spot, i) => place(feed, 6 + i * 7, { key: `spot-${spot.name}`, node: <RestaurantSpotlight spot={spot} /> }));
    // Today's rivalry and games in progress.
    const live = (games ?? []).filter(g => g.state === "in");
    const myLive = live.filter(g => myLeagues.includes(g.league)).slice(0, 3);
    const rivalry = games && now ? pickRivalry(games, myLeagues, dayKey(now)) : undefined;
    const nextUp = myLive.length ? [] : (games ?? []).filter(g => g.state === "pre" && myLeagues.includes(g.league) && g.id !== rivalry?.id).slice(0, 1);
    const otherLive = live.find(g => !myLeagues.includes(g.league) && g.id !== rivalry?.id);
    if (otherLive) place(feed, 9, { key: `live-${otherLive.id}`, node: <Fresh><LivePost game={otherLive} /></Fresh> });
    if (rivalry) place(feed, 2, { key: `rivalry-${rivalry.id}`, node: <RivalryPost game={rivalry} /> });
    [...myLive, ...nextUp].filter(g => g.id !== rivalry?.id).reverse().forEach(g => place(feed, 1, { key: `live-${g.id}`, node: <LivePost game={g} /> }));
    // Countdowns to the fan's own plans lead the feed; with no plans yet, the next event that fits them does.
    const going = Object.entries(p.eventRsvps).flatMap(([id, status]) => {
      const party = anyWatchPartyById(id);
      const event = DISCOVERY_EVENTS.find(item => item.id === id) ?? (party ? watchPartyDiscoveryEvent(party) : undefined);
      return event && status === "going" ? [event] : [];
    });
    const soonest = (list: DiscoveryEvent[]) => [...list].sort((a, b) => (eventStart(a.date, a.time)?.getTime() ?? Infinity) - (eventStart(b.date, b.time)?.getTime() ?? Infinity));
    const suggestion = going.length ? [] : soonest(upcoming.filter(event => event.date && eventFits(interests, event) && event.city.startsWith(p.watchPartyCity))).slice(0, 1);
    [...soonest(going).map(event => ({ event, mine: true })), ...suggestion.map(event => ({ event, mine: false }))].reverse()
      .forEach(({ event, mine: own }) => { const at = feed.findIndex(item => item.key === `event-${event.id}`); if (at >= 0) feed.splice(at, 1); place(feed, 0, { key: `countdown-${event.id}`, node: <CountdownPost event={event} going={own} now={now} /> }); });
    return feed;
  }, [seed, now, interests, highlights, games, p.eventRsvps, p.followedTeams, p.watchPartyCity, myLeagues, feedTeams.join("|")]); // eslint-disable-line react-hooks/exhaustive-deps

  const picked = SPORT_OPTIONS.filter(s => interests.sports.includes(s.id));
  return <section className="fc-home-social" aria-label="Fan feed">
    <div className="fc-rail-heading"><h2>Recommended Restaurants</h2><Link to="/watch-parties/new">Host <ArrowUpRight size={12} /></Link></div>
    <div className="fc-restaurant-rail">{SAMPLE_RESTAURANTS.map(r => <Link key={r.name} to="/watch-parties/new" className="fc-restaurant-card"><img src={r.image} alt={r.name} loading="lazy" /><div><strong>{r.name}</strong><small><Utensils size={11} />{r.detail}</small></div></Link>)}</div>
    <div className="fc-rail-heading"><h2>For You</h2><button type="button" className="fc-feed-personalize" onClick={openInterests}><SlidersHorizontal size={12} />{picked.length ? "Edit interests" : "Personalize"}</button></div>
    {!!picked.length && <div className="fc-feed-picks" aria-label="Your sports">{picked.map(s => <span key={s.id}>{s.icon} {s.label}</span>)}<span className="fc-feed-picks-more">+ new finds</span></div>}
    {items.map(item => <div className="fc-feed-item" key={item.key}>{item.node}</div>)}
    <p className="fc-demo-note">Sample posts, venues and event dates · scores and highlights are real · not real accounts or bookings</p>
  </section>;
}

/** Marks a post from outside the fan's picks, added to help them find something new. */
function Fresh({ children }: { children: ReactNode }) { return <div className="fc-feed-fresh"><span className="fc-feed-tag">New for you</span>{children}</div>; }

function EventPost({ event, fresh }: { event: DiscoveryEvent; fresh: boolean }) {
  return <article className="fc-social-post fc-feed-event">
    <header><span className="fc-social-avatar"><CalendarDays size={15} /></span><div><strong>{fresh ? "Something new to try" : "An event for you"}</strong><small>{event.category} · {event.sport} · {event.city}</small></div></header>
    <ReferenceEventCard event={event} featured />
  </article>;
}

function CountdownPost({ event, going, now }: { event: DiscoveryEvent; going: boolean; now: Date | null }) {
  const label = now ? countdownLabel(event.date, event.time, now) : null;
  return <article className="fc-social-post fc-feed-countdown">
    <DiscoveryEventDestination event={event} className="fc-countdown-link">
      <img src={event.image} alt="" loading="lazy" />
      <div>
        <span className="fc-feed-tag">{going ? <><Check size={10} />You're going</> : "Coming up near you"}</span>
        <h3>{event.title}</h3>
        <p className="fc-countdown-time"><Timer size={15} />{label ?? formatEventDate(event.date)}</p>
        <small>{formatEventDate(event.date)}{event.time ? ` · ${event.time}` : ""} · Sample date</small>
      </div>
    </DiscoveryEventDestination>
    {going ? <Link to="/my-events" className="fc-social-cta">Open my pass <ArrowUpRight size={12} /></Link> : <DiscoveryEventDestination event={event} className="fc-social-cta">See the event <ArrowUpRight size={12} /></DiscoveryEventDestination>}
  </article>;
}

function LivePost({ game }: { game: ScoreGame }) {
  const live = game.state === "in";
  return <article className={`fc-social-post fc-feed-game${live ? " is-live" : ""}`}>
    <header><span className="fc-social-avatar"><Radio size={15} /></span><div><strong>{live ? "Live now" : "Up next"}</strong><small>{game.away.name} at {game.home.name} · Updates every 30 secs</small></div></header>
    <LiveGameCard game={game} />
  </article>;
}

function RivalryPost({ game }: { game: ScoreGame }) {
  const side = useSyncExternalStore(subscribeRivalry, rivalrySides, rivalrySides)[game.id];
  const status = game.state === "in" ? "Live now" : game.state === "post" ? "Final" : game.detail;
  return <article className="fc-social-post fc-feed-rivalry">
    <header><span className="fc-social-avatar"><Swords size={15} /></span><div><strong>Rivalry of the day</strong><small>{game.league} · {status}</small></div></header>
    <div className="fc-rivalry-sides" role="group" aria-label="Pick your side">{[game.away, game.home].map((team, i) =>
      <button key={i} type="button" className={side === team.abbr ? "is-mine" : ""} aria-pressed={side === team.abbr} onClick={() => backSide(game.id, team.abbr)}>
        {team.logo && <img src={team.logo} alt="" loading="lazy" />}<strong>{team.name || team.abbr}</strong>{game.state !== "pre" && <b>{team.score}</b>}<small>{side === team.abbr ? "Your side" : "Back them"}</small>
      </button>)}<span className="fc-rivalry-vs" aria-hidden="true">VS</span></div>
    <p>{side ? `You're with ${side}. Take it to the other side in the game chat.` : "Whose side are you on? Tap a team to back them."}</p>
    <Link to="/games/$league/$id" params={{ league: game.league, id: game.eventId }} className="fc-social-cta">Join the battle <ArrowUpRight size={12} /></Link>
  </article>;
}

function RestaurantSpotlight({ spot }: { spot: { name: string; detail: string; image: string } }) {
  return <article className="fc-social-post fc-feed-spot">
    <header><span className="fc-social-avatar"><Utensils size={15} /></span><div><strong>{spot.name}</strong><small>Restaurant spotlight · Sample venue</small></div></header>
    <div className="fc-social-media"><img src={spot.image} alt={spot.name} loading="lazy" /></div>
    <p><strong>{spot.name}</strong> {spot.detail.replace(/ · Sample$/, "")}. A spot built for game day with your people.</p>
    <Link to="/watch-parties/new" className="fc-social-cta">Plan a watch party here <ArrowUpRight size={12} /></Link>
  </article>;
}

export function SocialPost({ post }: { post: SocialPostPreview }) {
  const sharePath = post.partyId ? `/watch-parties/${post.partyId}` : post.teamId ? `/teams/${post.teamId}` : "/feed";
  const logo = post.teamId ? teamById(post.teamId)?.logo : undefined;
  return <article className="fc-social-post">
      <header>{logo ? <span className="fc-social-avatar fc-social-avatar-logo"><img src={logo} alt="" loading="lazy" /></span> : <span className="fc-social-avatar">{post.author.charAt(0)}</span>}<div><strong>{post.author}</strong><small><MapPin size={10} />{post.place}</small></div></header>
      <div className="fc-social-media">{post.media.kind === "video"
        ? <><FeedVideo src={post.media.src} poster={post.media.poster} label={post.caption} reel={{ id: post.id, author: post.author, sub: post.place, caption: post.caption, sharePath, ...(logo ? { logo } : {}), ...(post.teamId ? { teamId: post.teamId } : {}) }} /><span className="fc-social-clip"><Play size={10} fill="currentColor" />Clip</span></>
        : <img src={post.media.src} alt={post.caption} loading="lazy" />}</div>
      <PostActions target={{ id: post.id, title: post.caption, sharePath }} />
      <p><strong>{post.author}</strong> {post.caption}</p>
      {post.partyId && <Link to="/watch-parties/$id" params={{ id: post.partyId }} className="fc-social-cta">View watch party <ArrowUpRight size={12} /></Link>}
    </article>;
}
