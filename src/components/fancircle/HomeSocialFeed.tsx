import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { seededRandom, shuffled } from "@/lib/fancircle/shuffle";
import { Link } from "@tanstack/react-router";
import { BadgeCheck, MapPin, Play, Utensils, ArrowUpRight, CalendarDays, Crown, SlidersHorizontal, Swords } from "lucide-react";
import { SAMPLE_FAN_POSTS, SAMPLE_RESTAURANTS } from "@/lib/fancircle/watchParties";
import { postsForTeamIds, teamPosts, type SocialPostPreview } from "@/lib/fancircle/teamMedia";
import { homeCircleEvents, useHomeCircle } from "@/lib/fancircle/homeCircle";
import { gameForTeam } from "@/lib/fancircle/scores";
import { DISCOVERY_EVENTS, type DiscoveryEvent, SPONSOR_LEAD } from "@/lib/fancircle/eventDiscovery";
import { NO_INTERESTS, SPORT_OPTIONS, backSide, countdownLabel, eventFits, eventStart, feedClipSports, cardEvery, circleTeamIds, feedLeagues, likesSport, mixFeed, openInterests, pickRivalry, rivalrySides, subscribeRivalry, takeTurns, useFanInterests } from "@/lib/fancircle/fanInterests";
import { dayKey } from "@/lib/fancircle/highlightFeed";
import type { ScoreGame } from "@/lib/fancircle/scores";
import { useFanCirclePreview } from "./PreviewContext";
import { FeedVideo } from "./FeedVideo";
import { PostActions } from "./PostEngagement";
import { teamById } from "@/lib/fancircle/teamCatalog";
import { HighlightPostCard, useFeedHighlights, useTeamClips, type HighlightPost } from "./TeamHighlightPosts";
import { useScores } from "./TeamLiveGame";
import { ReferenceEventCard } from "./ReferenceEventCard";

type FeedItem = { key: string; node: ReactNode };
/** The sponsored cards shown in the feed, in this order (owner request): State Farm, Dr Pepper, DICK'S. */
const FEED_SPONSORED = SPONSOR_LEAD;
const SAMPLE_TEAMS = ["team-baylor-bears", "team-dallas-cowboys"];

/** Video-first home feed (owner request: rivalry of the day on top, then videos only with one event card after every six; events also sit in their own row above). Built around the fan's interests, with a little outside them for discovery. Posts, venues and event dates are illustrative samples; scores and highlights are real. */
export function HomeSocialFeed() {
  const p = useFanCirclePreview();
  const saved = useFanInterests();
  const interests = saved ?? NO_INTERESTS;
  const { mine: myLeagues, extra: otherLeagues } = useMemo(() => feedLeagues(interests), [interests]);
  // A new order on every visit, like a social feed; the seed and clock are drawn in the browser so the first paint matches the server.
  const [seed, setSeed] = useState(0);
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setSeed(1 + Math.floor(Math.random() * 2147483646)); setNow(new Date()); const t = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(t); }, []);

  // Teams in the fan's circles (followed or joined) lead the feed; the two sample teams only when their sport is one the fan picked.
  const circleTeams = circleTeamIds(p.followedTeams, p.joined);
  // A verified fan (one-circle preview) sees their own circle only: its team's clips, posts and events.
  const home = useHomeCircle(); const homeTeam = home ? teamById(home) : undefined;
  const teamClips = useTeamClips(homeTeam?.id ?? null);
  const feedTeams = homeTeam ? [homeTeam.id] : [...new Set([...circleTeams, ...SAMPLE_TEAMS.filter(id => likesSport(interests, teamById(id)?.league))])];
  const highlights = useFeedHighlights(feedTeams, homeTeam ? [] : myLeagues, homeTeam ? [] : otherLeagues, homeTeam ? [] : feedClipSports(interests), saved !== null || !!homeTeam);
  const games = useScores();
  const upcoming = useMemo(() => (homeTeam ? homeCircleEvents(homeTeam.id) : DISCOVERY_EVENTS)
    .filter(event => homeTeam || !now || countdownLabel(event.date, event.time, now) !== null)
    .filter(event => homeTeam ? true : eventFits(interests, event))
    .sort((a, b) => homeTeam ? 0 : (eventStart(a.date, a.time)?.getTime() ?? Infinity) - (eventStart(b.date, b.time)?.getTime() ?? Infinity)), [interests, now, homeTeam]);

  // A video feed: the fan's circle teams first, then the most talked-about highlights, with fan videos and a few new finds between them.
  const items = useMemo(() => {
    const random = seed ? seededRandom(seed) : null;
    const mixUp = <T,>(list: T[]) => random ? shuffled(list, random) : list;
    const inCircle = (teamId?: string) => Boolean(teamId && circleTeams.includes(teamId));
    const fits = (post: SocialPostPreview) => !post.teamId || inCircle(post.teamId) || likesSport(interests, teamById(post.teamId)?.league);
    const videos = [...SAMPLE_FAN_POSTS, ...postsForTeamIds([...new Set([...feedTeams, ...SAMPLE_TEAMS])])].filter((post, i, all) => post.media.kind === "video" && all.findIndex(x => x.id === post.id) === i);
    const asPost = (post: SocialPostPreview): FeedItem => ({ key: post.id, node: <SocialPost post={post} /> });
    const asHighlight = (h: HighlightPost): FeedItem => ({ key: h.key, node: <HighlightPostCard post={h} /> });
    const asEvent = (event: DiscoveryEvent, sponsored: boolean): FeedItem => ({ key: `event-${event.id}`, node: <EventPost event={event} sponsored={sponsored} /> });
    if (homeTeam) {
      const seen = new Set<string>();
      const clips = mixUp([...(highlights?.mine ?? []), ...teamClips].filter(h => h.teamId === homeTeam.id && !seen.has(h.highlight.id) && Boolean(seen.add(h.highlight.id)))).map(asHighlight);
      const fanPosts: SocialPostPreview[] = SAMPLE_FAN_POSTS;
      const posts = mixUp([...fanPosts.filter(post => post.teamId === homeTeam.id), ...teamPosts(homeTeam)].filter((post, i, all) => all.findIndex(x => x.id === post.id) === i)).map(asPost);
      const feed = cardEvery(takeTurns(clips, posts), upcoming.map(event => asEvent(event, FEED_SPONSORED.includes(event.id))));
      const game = games ? gameForTeam(games, homeTeam.name) : undefined;
      if (game) feed.unshift({ key: `rivalry-${game.id}`, node: <RivalryPost game={game} /> });
      return feed;
    }
    const own = highlights?.mine ?? [];
    const first = [...own.filter(h => inCircle(h.teamId)).map(asHighlight), ...videos.filter(post => inCircle(post.teamId)).map(asPost)];
    // Debates, athlete videos, fan reactions, behind-the-scenes clips and watch-party recaps: one after every two highlights.
    const moments = mixUp([...(highlights?.moments ?? []).map(asHighlight), ...videos.filter(post => fits(post) && !inCircle(post.teamId)).map(asPost)]);
    const rest = mixFeed(own.filter(h => !inCircle(h.teamId)).map(asHighlight), moments, 3);
    const extra = [
      ...(highlights?.extra ?? []).map(h => ({ key: h.key, node: <Fresh><HighlightPostCard post={h} /></Fresh> })),
      ...mixUp(videos.filter(post => !fits(post))).map(post => ({ key: post.id, node: <Fresh><SocialPost post={post} /></Fresh> })),
    ];
    // After every six videos, one event: sponsored and recommended take turns.
    const sponsored = FEED_SPONSORED.flatMap(id => { const event = DISCOVERY_EVENTS.find(item => item.id === id); return event ? [asEvent(event, true)] : []; });
    const recommended = upcoming.filter(event => event.kind !== "premium").map(event => asEvent(event, false));
    const feed = cardEvery([...first, ...mixFeed(rest, extra)], takeTurns(sponsored, recommended));
    const rivalry = games && now ? pickRivalry(games, myLeagues, dayKey(now)) : undefined;
    if (rivalry) feed.unshift({ key: `rivalry-${rivalry.id}`, node: <RivalryPost game={rivalry} /> });
    return feed;
  }, [seed, now, interests, highlights, games, upcoming, myLeagues, feedTeams.join("|"), circleTeams.join("|"), homeTeam, teamClips]); // eslint-disable-line react-hooks/exhaustive-deps

  const picked = SPORT_OPTIONS.filter(s => interests.sports.includes(s.id));
  return <section className="fc-home-social" aria-label="Fan feed">
    {!homeTeam && <><div className="fc-rail-heading"><h2>Recommended Restaurants</h2><Link to="/watch-parties/new">Host <ArrowUpRight size={12} /></Link></div>
    <div className="fc-restaurant-rail">{SAMPLE_RESTAURANTS.map(r => <Link key={r.name} to="/watch-parties/new" className="fc-restaurant-card"><img src={r.image} alt={r.name} loading="lazy" /><div><strong>{r.name}</strong><small><Utensils size={11} />{r.detail}</small></div></Link>)}</div></>}
    {!!upcoming.length && <><div className="fc-rail-heading"><h2>{homeTeam ? `${homeTeam.name} events` : "Events for you"}</h2><Link to="/discover">See all <ArrowUpRight size={12} /></Link></div>
    <div className="fc-reference-grid" aria-label={homeTeam ? "Your circle's events" : "Events for you"}>{upcoming.map(event => <ReferenceEventCard key={event.id} event={event} />)}</div></>}
    <div className="fc-rail-heading"><h2>{homeTeam ? `${homeTeam.name} feed` : "For You"}</h2>{!homeTeam && <button type="button" className="fc-feed-personalize" onClick={openInterests}><SlidersHorizontal size={12} />{picked.length ? "Edit interests" : "Personalize"}</button>}</div>
    {homeTeam && <p className="fc-verified-chip"><BadgeCheck size={13} />Verified fan · only {homeTeam.name} posts, videos and events</p>}
    {homeTeam && !items.length && <p className="fc-muted">Loading the latest {homeTeam.name} videos…</p>}
    {!homeTeam && !!picked.length && <div className="fc-feed-picks" aria-label="Your sports">{picked.map(s => <span key={s.id}>{s.icon} {s.label}</span>)}<span className="fc-feed-picks-more">+ new finds</span></div>}
    {items.map(item => <div className="fc-feed-item" key={item.key}>{item.node}</div>)}
    <p className="fc-demo-note">Sample posts, venues, event dates, reaction counts and comments · scores and highlights are real · not real accounts or bookings</p>
  </section>;
}

function EventPost({ event, sponsored }: { event: DiscoveryEvent; sponsored: boolean }) {
  return <article className="fc-social-post fc-feed-event">
    <header><span className="fc-social-avatar">{sponsored ? <Crown size={15} /> : <CalendarDays size={15} />}</span><div><strong>{sponsored ? "Sponsored event" : "Recommended for you"}</strong><small>{event.category} · {event.city}</small></div></header>
    <ReferenceEventCard event={event} featured />
  </article>;
}

/** Marks a post from outside the fan's picks, added to help them find something new. */
function Fresh({ children }: { children: ReactNode }) { return <div className="fc-feed-fresh"><span className="fc-feed-tag">New for you</span>{children}</div>; }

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

export function SocialPost({ post }: { post: SocialPostPreview }) {
  const sharePath = post.partyId ? `/watch-parties/${post.partyId}` : post.teamId ? `/teams/${post.teamId}` : "/feed";
  const logo = post.teamId ? teamById(post.teamId)?.logo : undefined;
  return <article className="fc-social-post">
      <header>{logo ? <span className="fc-social-avatar fc-social-avatar-logo"><img src={logo} alt="" loading="lazy" /></span> : <span className="fc-social-avatar">{post.author.charAt(0)}</span>}<div><strong>{post.author}</strong><small><MapPin size={10} />{post.place}</small></div></header>
      <div className="fc-social-media">{post.media.kind === "video"
        ? <><FeedVideo src={post.media.src} poster={post.media.poster} label={post.caption} reel={{ id: post.id, author: post.author, sub: post.place, caption: post.caption, sharePath, ...(logo ? { logo } : {}), ...(post.teamId ? { teamId: post.teamId } : {}) }} /><span className="fc-social-clip"><Play size={10} fill="currentColor" />{post.tag ?? "Clip"}</span></>
        : <img src={post.media.src} alt={post.caption} loading="lazy" />}</div>
      <PostActions target={{ id: post.id, title: post.caption, sharePath }} />
      <p><strong>{post.author}</strong> {post.caption}</p>
      {post.partyId && <Link to="/watch-parties/$id" params={{ id: post.partyId }} className="fc-social-cta">View watch party <ArrowUpRight size={12} /></Link>}
    </article>;
}
