import { TeamLiveGame } from "./TeamLiveGame";
import { TeamSchedule } from "./TeamSchedule";
import { CircleChat } from "./CircleChat";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ThemeSettings } from "./ThemeSettings";
import { Globe, MapPin, Settings2, Users, Plus, ArrowUpRight, Check, Crown, Search, CalendarCheck, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PREVIEW_CIRCLES, PREVIEW_POSTS, PREVIEW_FAN, PREVIEW_PROFILE_MOMENTS } from "@/lib/fancircle/previewFixtures";
import { MEMBERSHIP_LABELS } from "@/lib/fancircle/contracts";
import { useFanCirclePreview } from "./PreviewContext";
import { Avatar, Composer, EmptyState, FollowButton, InviteControls, JoinButton, PostCard, ShareButton } from "./SocialControls";

import { EventShowcase } from "./EventShowcase";
import { COMMUNITY_GROUPS } from "@/lib/playersTvCommunity";
import { GROUP_LEAGUES, searchGroups } from "@/lib/playersTvLeagues";
import { ProfileGallery } from "./ProfileGallery";
import { LocationControl } from "./LocationControl";
import { fanByHandle, fanInitials, fanMoments, searchFans, type DirectoryFan } from "@/lib/fancircle/fanDirectory";
import { FanCircleHome } from "./ReferenceScreens";
import { TEAM_PROFILES, communityTeamsForLeague } from "@/lib/fancircle/teamCatalog";
import { allPreviewCircles, COMMUNITY_TEAM_IDS, eventsForTeams, previewCircleById, teamFanCircle } from "@/lib/fancircle/teamContent";
import { DISCOVERY_EVENTS } from "@/lib/fancircle/eventDiscovery";
import { teamDiscoveryEvent, teamPosts } from "@/lib/fancircle/teamMedia";
import { SocialPost } from "./HomeSocialFeed";
import { ReferenceEventCard } from "./ReferenceEventCard";
import { TeamRail, TeamRow } from "./TeamProfiles";
import { TeamLogoMarquee } from "./TeamLogoMarquee";
import { ProfileEventCollection } from "./ProfileEventCollection";
import { ReservationCard } from "./ReservationCard";
import { nextReservation } from "@/lib/fancircle/reservations";

export function FeedPage() {
  return <FanCircleHome />;
}
export function ProfilePage({ handle }: { handle?: string }) {
  const p = useFanCirclePreview(); const own = !handle; const [editing, setEditing] = useState(false); const [draft, setDraft] = useState(p.profile); const fan = handle ? fanByHandle(handle) : undefined; const person = own ? p.profile : { ...PREVIEW_FAN, ...fan, avatar: fan?.avatar ?? "" };
  if (handle && !fan) return <EmptyState title="Profile unavailable" text="This fan profile isn’t connected yet." />;
  const path = own ? "/profile" : `/profiles/${handle}`;
  const moments = own || person.handle === PREVIEW_FAN.handle || !fan ? PREVIEW_PROFILE_MOMENTS.map(m => ({ id: m.id, image: m.image, text: m.text })) : fanMoments(fan);
  const booked = own ? nextReservation(p.reservations) : undefined;
  const plans = p.reservations.length + Object.keys(p.eventRsvps).length;
  const stats: [string | number, string][] = own ? [[moments.length, "Moments"], [p.joined.length, "Circles"], [p.followedTeams.length, "Teams"]] : [[moments.length, "Moments"], ["—", "Followers"], ["—", "Following"]];
  return <><div className="fc-pf">
    <div className="fc-pf-stage">
      <article className="fc-pf-card">
        <img className="fc-pf-cover" src={person.cover} alt="" />
        <span className="fc-pf-glass" aria-hidden="true" />
        <div className="fc-pf-id"><span className="fc-ig-ring">{person.avatar ? <Avatar src={person.avatar} large /> : <span className="fc-avatar fc-avatar-large fc-fan-initials" aria-hidden="true">{fanInitials(person.name)}</span>}</span>
          <div><h1>{person.name}</h1><p className="fc-ig-handle">@{person.handle}</p></div></div>
      </article>
      <div className="fc-pf-reflect" aria-hidden="true"><img src={person.cover} alt="" /></div>
    </div>
    <section className="fc-pf-body">
    <dl className="fc-pf-stats">{stats.map(([value, label]) => <div className="fc-pf-stat" key={label}><dd>{value}</dd><dt>{label}</dt></div>)}</dl>
    <p className="fc-pf-bio">{person.bio}</p>
    <div className="fc-ig-actions">{own ? <Button variant="outline" onClick={() => { setDraft(p.profile); setEditing(!editing); }}><Settings2 />Edit profile</Button> : <FollowButton id={person.id} />}<ShareButton title={person.name} path={path} label="Share" /></div>
    {editing && <form className="fc-form" onSubmit={e => { e.preventDefault(); p.setProfile(draft); setEditing(false); p.setNotice("Profile preview updated for this session. Nothing was saved to an account."); }}><label>Display name<input required value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} /></label><label>Username<input required pattern="[a-zA-Z0-9_]+" value={draft.handle} onChange={e => setDraft({ ...draft, handle: e.target.value })} /></label><label>Biography<textarea value={draft.bio} onChange={e => setDraft({ ...draft, bio: e.target.value })} /></label><label>Favorite teams<input value={draft.teams.join(", ")} onChange={e => setDraft({ ...draft, teams: e.target.value.split(",").map(v => v.trim()) })} /></label><Button type="submit"><Check />Save preview</Button></form>}
    {own && <div className="fc-pf-links">
      <Link className="fc-pf-link" to="/my-events"><span className="fc-pf-link-icon"><CalendarCheck size={17} aria-hidden="true" /></span><strong>My Events</strong><small>{plans ? `${plans} ${plans === 1 ? "plan" : "plans"} · reservations and RSVPs` : "Reservations and RSVPs"}</small><ArrowUpRight size={15} aria-hidden="true" /></Link>
      <Link className="fc-pf-link fc-pf-link-wide" to="/my-deals"><span className="fc-pf-link-icon"><Tag size={17} aria-hidden="true" /></span><strong>My Deals &amp; Rewards</strong><small>{p.wallet.length ? `${p.wallet.length} saved or active · demo offers` : "Saved deals and coupons"}</small><ArrowUpRight size={15} aria-hidden="true" /></Link>
      <Link className="fc-pf-link" to="/membership"><span className="fc-pf-link-icon"><Crown size={17} aria-hidden="true" /></span><strong>Membership</strong><small>{MEMBERSHIP_LABELS[p.membership]}</small><ArrowUpRight size={15} aria-hidden="true" /></Link>
    </div>}
    {booked && <div className="fc-pf-next"><h2>Next reservation</h2><ReservationCard reservation={booked} /></div>}
    {own && <LocationControl compact />}
    <TeamLogoMarquee names={person.teams} label="Favorite teams" />
    <span className="fc-fixture-label">{own ? "Your profile · design preview · follower counts pending" : "Sample fan profile · follower counts pending"}</span>
  </section></div><ProfileGallery person={{ name: person.name, handle: person.handle, avatar: person.avatar }} moments={moments} own={own} />{own && <ProfileEventCollection />}{own && <ThemeSettings />}{own && <section className="fc-section"><TeamRail ids={p.followedTeams} title="Teams you follow" /></section>}<section className="fc-section"><h2>{own ? "Your circles" : "Fan circles"}</h2>{(own ? allPreviewCircles(p.createdCircles).filter(c => p.joined.includes(c.id)) : PREVIEW_CIRCLES).map(c => <div className="fc-circle-row" key={c.id}><Link to="/circles/$id" params={{ id: c.id }}><img src={c.image} alt="" /><div><strong>{c.name}</strong><small>Member count pending</small></div></Link><JoinButton id={c.id} /></div>)}{own && !p.joined.length && <EmptyState title="Find your circle" text="Your joined communities will appear here." />}</section></>;
}
export function CirclesPage({ embedded }: { embedded?: { query: string } } = {}) {
  const [ownQuery, setQuery] = useState("");
  const query = embedded?.query ?? ownQuery;
  const [tab, setTab] = useState("Explore");
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Teams");
  const p = useFanCirclePreview();
  const joinedTeamCircles = tab === "My Circles" ? TEAM_PROFILES.map(teamFanCircle).filter(circle => p.joined.includes(circle.id)) : [];
  const friendsTab = tab === "Friends";
  const fansOnly = friendsTab || query.trim().startsWith("@");
  const fans = friendsTab || query.trim() ? searchFans(query, p.profile.handle) : [];
  const circles = [...PREVIEW_CIRCLES, ...joinedTeamCircles, ...p.createdCircles].filter(c => c.name.toLowerCase().includes(query.toLowerCase()) && (tab !== "My Circles" || p.joined.includes(c.id)));
  return <section className="fc-communities-reference">
    <header className="fc-reference-title"><h1>Communities</h1><Button variant="ghost" size="icon" aria-label="Create community" onClick={() => setCreating(!creating)}><Plus /></Button></header>
    {!embedded && <div className="fc-community-search"><Search size={17} /><input className="fc-search-input" aria-label="Search circles and usernames" placeholder="Search circles, teams or @usernames" value={query} onChange={e => setQuery(e.target.value)} /></div>}
    <div className="fc-reference-filters" role="tablist" aria-label="Community categories">{["Explore", "Friends", "My Circles", "Teams", "Athletes", "Cities"].map(label => <Button variant="outline" key={label} role="tab" aria-selected={tab === label} className={tab === label ? "fc-filter-selected" : ""} onClick={() => setTab(label)}>{label}</Button>)}</div>
    {creating && <form className="fc-form" onSubmit={e => { e.preventDefault(); const id = `preview-created-${p.createdCircles.length + 1}`; p.setCreatedCircles([...p.createdCircles, { id, name: name.trim(), category, description: "A new fan community · session-only preview", image: PREVIEW_CIRCLES[0]?.image ?? "" }]); p.toggleJoin(id); setName(""); setCreating(false); p.setNotice("Community created for this preview session only. No real group was created."); }}><h2>Create a community</h2><label>Community name<input required maxLength={60} value={name} onChange={e => setName(e.target.value)} /></label><label>Category<select value={category} onChange={e => setCategory(e.target.value)}>{["Teams", "Cities", "Athletes", "Shared interests"].map(value => <option key={value}>{value}</option>)}</select></label><Button type="submit" disabled={!name.trim()}><Plus size={16} />Create preview community</Button></form>}
    {(fansOnly || fans.length > 0) && <section className="fc-section fc-fan-search" aria-label="Fans"><div className="fc-section-title"><h2>{query.trim() ? "Fans" : "Find your friends"}</h2></div>
      <div className="fc-group-list">{fans.map(fan => <FanRow key={fan.id} fan={fan} />)}</div>
      {!fans.length && <p className="fc-muted" role="status">No fan found with that username. Check the spelling and try again.</p>}
      <p className="fc-fixture-label">Sample fans · follows are session-only previews</p></section>}
    {!fansOnly && tab !== "Teams" && <div className="fc-group-list">{circles.map(c => <article className="fc-group-row" key={c.id}><Link to="/circles/$id" params={{ id: c.id }}><img src={c.image} alt="" /><div><h3>{c.name}</h3><p>{c.category} · Free</p></div></Link><JoinButton id={c.id} short />{p.createdCircles.some(created => created.id === c.id) && <Button size="icon" variant="ghost" aria-label={`Delete preview community ${c.name}`} onClick={() => { p.setCreatedCircles(p.createdCircles.filter(created => created.id !== c.id)); if (p.joined.includes(c.id)) p.toggleJoin(c.id); }}>×</Button>}</article>)}</div>}
    {!fansOnly && tab === "My Circles" && !circles.length && <EmptyState title="Find your people" text="Your joined communities will appear here." />}
    {!fansOnly && <PlayersCircleGroups query={query} onlyJoined={tab === "My Circles"} category={tab} />}
    <p className="fc-demo-note">All communities are free · joins and new circles are session-only previews</p>
  </section>;
}

function FanRow({ fan }: { fan: DirectoryFan }) {
  return <article className="fc-group-row fc-fan-row"><Link to="/profiles/$handle" params={{ handle: fan.handle }} aria-label={`Open ${fan.name}, @${fan.handle}`}>{fan.avatar ? <img src={fan.avatar} alt="" /> : <span className="fc-fan-initials" aria-hidden="true">{fanInitials(fan.name)}</span>}<div><h3>{fan.name}</h3><p>@{fan.handle}</p></div></Link><FollowButton id={fan.id} /></article>;
}

function PlayersCircleGroups({ query, onlyJoined = false, category = "Explore" }: { query: string; onlyJoined?: boolean; category?: string }) {
  const p = useFanCirclePreview();
  const [league, setLeague] = useState("All");
  const [teamLimit, setTeamLimit] = useState(18);
  const groups = searchGroups(COMMUNITY_GROUPS, query).filter(g => (!onlyJoined || p.joined.includes(g.id)) && (category !== "Athletes" || /athlete|fan club/i.test(g.name)) && (category !== "Cities" || /local|city|events/i.test(g.name)));
  const teams = searchGroups(communityTeamsForLeague(league).filter(t => !onlyJoined || p.followedTeams.includes(t.id)), query);
  return <>
    {category !== "Teams" && <section className="fc-section"><div className="fc-section-title"><h2>Players Circle groups</h2><span className="fc-free-chip">Free</span></div>
      <div className="fc-group-list">{groups.map(g => <article className="fc-group-row" key={g.id}><Link to="/circles/$id" params={{ id: g.id }}><img src={g.image} alt="" /><div><h3>{g.name}</h3><p>{g.blurb}</p></div></Link><JoinButton id={g.id} short /></article>)}{!groups.length && <p className="fc-muted">No groups match.</p>}</div></section>}
    {!onlyJoined && category !== "Athletes" && category !== "Cities" && <section className="fc-section fc-community-teams"><div className="fc-section-title"><h2>Teams</h2><span className="fc-free-chip">Free</span></div>
      <div className="fc-filter-tabs fc-league-tabs" role="tablist" aria-label="Leagues">{["All", ...GROUP_LEAGUES].map(l => <Button key={l} variant="outline" role="tab" aria-selected={league === l} className={league === l ? "fc-filter-selected" : ""} onClick={() => { setLeague(l); setTeamLimit(18); }}>{l}</Button>)}</div>
      <div className="fc-group-list fc-community-team-list">{teams.slice(0, teamLimit).map(t => <TeamRow key={t.id} team={t} />)}{!teams.length && <p className="fc-muted">No teams match.</p>}</div>
      {teams.length > teamLimit && <Button variant="outline" className="fc-community-more" onClick={() => setTeamLimit(teamLimit + 30)}>Show more teams</Button>}
      <p className="fc-muted fc-community-count">Showing {Math.min(teamLimit, teams.length)} of {teams.length} · College included</p>
      <Button variant="outline" asChild><Link to="/teams">Explore all team profiles<ArrowUpRight size={14} /></Link></Button><p className="fc-fixture-label">Following a team joins its main Fan Circle · session-only preview.</p></section>}
  </>;
}
export function CirclePage({ id }: { id: string }) {
  const p = useFanCirclePreview();
  const circle = previewCircleById(id, p.createdCircles);
  const [tab, setTab] = useState("Posts");
  if (!circle) return <EmptyState title="Circle unavailable" text="This community isn’t connected yet." />;
  const joined = p.joined.includes(id);
  const teamIds = circle.teamIds ?? COMMUNITY_TEAM_IDS[id] ?? [];
  const teams = teamIds.flatMap(teamId => { const team = TEAM_PROFILES.find(item => item.id === teamId); return team ? [team] : []; });
  const teamEvents = teams.flatMap(team => {
    const primary = teamDiscoveryEvent(team);
    return [primary, ...eventsForTeams([team.id]).filter(event => event.id !== primary.id)];
  });
  const groupEvents = circle.id === "local-events-tx"
    ? DISCOVERY_EVENTS.filter(event => ["Austin", "Dallas", "Waco", "Houston", "Frisco"].includes(event.city))
    : circle.id === "football-fans"
      ? DISCOVERY_EVENTS.filter(event => ["NFL", "College"].includes(event.sport))
      : circle.id === "basketball"
        ? DISCOVERY_EVENTS.filter(event => ["NBA", "WNBA", "College"].includes(event.sport))
        : ["athlete-fan-clubs", "athlete-news"].includes(circle.id)
          ? DISCOVERY_EVENTS.filter(event => event.kind === "premium")
          : [];
  const events = teamIds.length ? teamEvents : groupEvents;
  const fanPosts = teams.flatMap(team => teamPosts(team));
  const standardPosts = PREVIEW_POSTS.filter(post => post.circleId === id);
  return <section className="fc-circle-page">
    <div className="fc-cover fc-circle-cover"><img src={circle.image} alt={`${circle.name} community`} /></div>
    <section className="fc-circle-intro"><p className="fc-eyebrow">FREE FANCIRCLE COMMUNITY</p><h1>{circle.name}</h1><TeamLogoMarquee names={teams.map(team => team.name)} label="Teams in this circle" /><p className="fc-meta"><Globe size={16} />Public circle <span>·</span> Members pending</p><p>{circle.description}</p><div className="fc-actions"><JoinButton id={id} /><ShareButton title={circle.name} path={`/circles/${id}`} label="Share circle" /></div><small className="fc-fixture-label">Sample community · joining is session-only · organizer and moderators pending connection</small></section>
    <TeamLiveGame teamNames={teams.map(t => t.name)} />
    {teams.slice(0, 2).map(t => <TeamSchedule key={t.id} team={t} />)}
    <div className="fc-line-tabs fc-circle-tabs" role="tablist" aria-label="Circle sections">{["Posts", "Chat", "Events", "Members"].map(t => <Button variant="ghost" role="tab" aria-selected={tab === t} className={tab === t ? "fc-active" : ""} onClick={() => setTab(t)} key={t}>{t}</Button>)}</div>
    <div className="fc-circle-content" role="tabpanel" aria-label={tab} key={tab}>
      {tab === "Posts" && <>{joined ? <Composer circleId={id} /> : <div className="fc-circle-gate"><Users /><div><strong>Join the conversation</strong><p>Read public posts now. Join this circle to post and chat in the preview.</p></div><JoinButton id={id} short /></div>}{standardPosts.map(post => <PostCard key={post.id} post={post} />)}{fanPosts.map(post => <SocialPost key={post.id} post={post} />)}{!standardPosts.length && !fanPosts.length && <EmptyState title="Start the conversation" text="This circle has no sample posts yet. Join to create a session-only preview post." />}<p className="fc-demo-note">Sample fan posts and media · not official team content or live activity</p></>}
      {tab === "Chat" && (joined ? <CircleChat id={id} name={circle.name} /> : <div className="fc-circle-gate fc-circle-chat-gate"><Users /><div><strong>Chat with your circle</strong><p>Join to open the session-only community chat preview.</p></div><JoinButton id={id} short /></div>)}
      {tab === "Events" && <section className="fc-circle-events"><div className="fc-rail-heading"><h2>Circle events</h2><span>{events.length} previews</span></div><p className="fc-muted">Sample events only. Dates, venues and availability are not confirmed.</p><div className="fc-reference-grid">{events.map(event => <ReferenceEventCard event={event} key={event.id} />)}</div>{!events.length && <EmptyState title="Plan the next get-together" text="No associated event previews yet. Host a watch party for this community." />}<Button variant="outline" asChild><Link to="/watch-parties/new"><Plus />Plan a watch party</Link></Button></section>}
      {tab === "Members" && <>{joined && <article className="fc-circle-row fc-circle-member"><Link to="/profile"><img src={p.profile.avatar} alt="Your sample profile" /><div><strong>{p.profile.name}</strong><small>You · joined in this preview</small></div></Link><Check size={16} /></article>}<EmptyState title="Your community, together" text="Other members, real totals and moderator roles will appear after the company backend connects." /></>}
    </div>
    <section className="fc-section"><InviteControls title={circle.name} path={`/circles/${id}`} /></section>
  </section>;
}
export function WatchPartyCard() { return <article className="fc-watch-card"><img src={PREVIEW_CIRCLES[0]?.image} alt="Game-day fans" /><div><p className="fc-eyebrow">FAN-ORGANIZED · DESIGN PREVIEW</p><h3>Cowboys Watch Party</h3><p><MapPin size={14} />Chicago · venue not confirmed</p><small>Game time, capacity and booking terms pending</small><Button variant="outline" asChild><Link to="/watch-parties/$id" params={{ id: "preview-cowboys-watch-party" }}>View watch party<ArrowUpRight /></Link></Button></div></article>; }