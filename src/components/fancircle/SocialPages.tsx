import { CircleChat } from "./CircleChat";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Globe, MapPin, Settings2, Users, Plus, ArrowUpRight, Check, Crown, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PREVIEW_CIRCLES, PREVIEW_POSTS, PREVIEW_FAN } from "@/lib/fancircle/previewFixtures";
import { MEMBERSHIP_LABELS } from "@/lib/fancircle/contracts";
import { useFanCirclePreview } from "./PreviewContext";
import { Avatar, Composer, EmptyState, FollowButton, InviteControls, JoinButton, PostCard, ShareButton } from "./SocialControls";

import { EventShowcase } from "./EventShowcase";
import { COMMUNITY_GROUPS } from "@/lib/playersTvCommunity";
import { GROUP_LEAGUES, searchGroups } from "@/lib/playersTvLeagues";
import { ProfileGallery } from "./ProfileGallery";
import { FanCircleHome } from "./ReferenceScreens";
import { TEAM_PROFILES, communityTeamsForLeague } from "@/lib/fancircle/teamCatalog";
import { COMMUNITY_TEAM_IDS, type TeamCommunity } from "@/lib/fancircle/teamContent";
import { TeamRail, TeamRow } from "./TeamProfiles";

export function FeedPage() {
  return <FanCircleHome />;
}
export function ProfilePage({ handle }: { handle?: string }) {
  const p = useFanCirclePreview(); const own = !handle; const [editing, setEditing] = useState(false); const [draft, setDraft] = useState(p.profile); const person = own ? p.profile : PREVIEW_FAN;
  if (handle && handle !== "mayaj" && handle !== "jordancourtside") return <EmptyState title="Profile unavailable" text="This fan profile isn’t connected yet." />;
  return <><div className="fc-cover"><img src={person.cover} alt="Arena lights" /><ShareButton title={person.name} path={own ? "/profile" : `/profiles/${handle}`} /></div><section className="fc-profile"><Avatar src={person.avatar} large /><div className="fc-profile-top"><span className="fc-fixture-label">{own ? "Your profile · design preview" : "Sample fan profile"}</span>{own ? <Button variant="outline" onClick={() => { setDraft(p.profile); setEditing(!editing); }}><Settings2 />Edit profile</Button> : <FollowButton id={handle === "jordancourtside" ? "preview-jordan" : person.id} />}</div><h1>{handle === "jordancourtside" ? "Jordan Davis" : person.name}</h1><p className="fc-muted">@{handle || person.handle}</p><p>{person.bio}</p><p className="fc-meta"><MapPin size={16} />{person.city}</p><div className="fc-team-tags">{person.teams.map(t => { const team = TEAM_PROFILES.find(team => team.name === t); return team ? <Link key={t} to="/teams/$id" params={{ id: team.id }}>{t}</Link> : <span key={t}>{t}</span>; })}</div><div className="fc-profile-stats"><span>Followers <strong>—</strong></span><span>Following <strong>—</strong></span></div>{own && <Link className="fc-membership-link" to="/membership"><Crown size={18} />{MEMBERSHIP_LABELS[p.membership]}<ArrowUpRight size={16} /></Link>}{editing && <form className="fc-form" onSubmit={e => { e.preventDefault(); p.setProfile(draft); setEditing(false); p.setNotice("Profile preview updated for this session. Nothing was saved to an account."); }}><label>Display name<input required value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} /></label><label>Username<input required pattern="[a-zA-Z0-9_]+" value={draft.handle} onChange={e => setDraft({ ...draft, handle: e.target.value })} /></label><label>Biography<textarea value={draft.bio} onChange={e => setDraft({ ...draft, bio: e.target.value })} /></label><label>City<input value={draft.city} onChange={e => setDraft({ ...draft, city: e.target.value })} /></label><label>Favorite teams<input value={draft.teams.join(", ")} onChange={e => setDraft({ ...draft, teams: e.target.value.split(",").map(v => v.trim()) })} /></label><Button type="submit"><Check />Save preview</Button></form>}<ShareButton title={person.name} path={own ? "/profile" : `/profiles/${handle}`} label="Share profile" /></section><ProfileGallery handle={handle || person.handle} own={own} />{own && <section className="fc-section"><TeamRail ids={p.followedTeams} title="Teams you follow" /></section>}<section className="fc-section"><h2>{own ? "Your circles" : "Fan circles"}</h2>{PREVIEW_CIRCLES.filter(c => !own || p.joined.includes(c.id)).map(c => <div className="fc-circle-row" key={c.id}><Link to="/circles/$id" params={{ id: c.id }}><img src={c.image} alt="" /><div><strong>{c.name}</strong><small>Member count pending</small></div></Link><JoinButton id={c.id} /></div>)}{own && !p.joined.length && <EmptyState title="Find your circle" text="Your joined communities will appear here." />}</section></>;
}
export function CirclesPage() {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("Explore");
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Teams");
  const p = useFanCirclePreview();
  const circles = [...PREVIEW_CIRCLES, ...p.createdCircles].filter(c => c.name.toLowerCase().includes(query.toLowerCase()) && (tab !== "My Circles" || p.joined.includes(c.id)));
  return <section className="fc-communities-reference">
    <header className="fc-reference-title"><h1>Communities</h1><Button variant="ghost" size="icon" aria-label="Create community" onClick={() => setCreating(!creating)}><Plus /></Button></header>
    <div className="fc-community-search"><Search size={17} /><input className="fc-search-input" aria-label="Find a circle" placeholder="Search communities, teams and cities" value={query} onChange={e => setQuery(e.target.value)} /></div>
    <div className="fc-reference-filters" role="tablist" aria-label="Community categories">{["Explore", "My Circles", "Teams", "Athletes", "Cities"].map(label => <Button variant="outline" key={label} role="tab" aria-selected={tab === label} className={tab === label ? "fc-filter-selected" : ""} onClick={() => setTab(label)}>{label}</Button>)}</div>
    {creating && <form className="fc-form" onSubmit={e => { e.preventDefault(); const id = `preview-created-${p.createdCircles.length + 1}`; p.setCreatedCircles([...p.createdCircles, { id, name: name.trim(), category, description: "A new fan community · session-only preview", image: PREVIEW_CIRCLES[0]?.image ?? "" }]); p.toggleJoin(id); setName(""); setCreating(false); p.setNotice("Community created for this preview session only. No real group was created."); }}><h2>Create a community</h2><label>Community name<input required maxLength={60} value={name} onChange={e => setName(e.target.value)} /></label><label>Category<select value={category} onChange={e => setCategory(e.target.value)}>{["Teams", "Cities", "Athletes", "Shared interests"].map(value => <option key={value}>{value}</option>)}</select></label><Button type="submit" disabled={!name.trim()}><Plus size={16} />Create preview community</Button></form>}
    {tab !== "Teams" && <div className="fc-group-list">{circles.map(c => <article className="fc-group-row" key={c.id}><Link to="/circles/$id" params={{ id: c.id }}><img src={c.image} alt="" /><div><h3>{c.name}</h3><p>{c.category} · Free</p></div></Link><JoinButton id={c.id} short />{p.createdCircles.some(created => created.id === c.id) && <Button size="icon" variant="ghost" aria-label={`Delete preview community ${c.name}`} onClick={() => { p.setCreatedCircles(p.createdCircles.filter(created => created.id !== c.id)); if (p.joined.includes(c.id)) p.toggleJoin(c.id); }}>×</Button>}</article>)}</div>}
    {tab === "My Circles" && !circles.length && <EmptyState title="Find your people" text="Your joined communities will appear here." />}
    <PlayersCircleGroups query={query} onlyJoined={tab === "My Circles"} category={tab} />
    <p className="fc-demo-note">All communities are free · joins and new circles are session-only previews</p>
  </section>;
}

function PlayersCircleGroups({ query, onlyJoined = false, category = "Explore" }: { query: string; onlyJoined?: boolean; category?: string }) {
  const p = useFanCirclePreview();
  const [league, setLeague] = useState("All");
  const [teamLimit, setTeamLimit] = useState(18);
  const groups = searchGroups(COMMUNITY_GROUPS, query).filter(g => (!onlyJoined || p.joined.includes(g.id)) && (category !== "Athletes" || /athlete|fan club/i.test(g.name)) && (category !== "Cities" || /local|city|events/i.test(g.name)));
  const teams = searchGroups(communityTeamsForLeague(league).filter(t => !onlyJoined || p.followedTeams.includes(t.id)), query);
  return <>
    {category !== "Teams" && <section className="fc-section"><div className="fc-section-title"><h2>Players Circle groups</h2><span className="fc-free-chip">Free</span></div>
      <div className="fc-group-list">{groups.map(g => <article className="fc-group-row" key={g.id}><img src={g.image} alt="" /><div><h3>{g.name}</h3><p>{g.blurb}</p></div><JoinButton id={g.id} short /></article>)}{!groups.length && <p className="fc-muted">No groups match.</p>}</div></section>}
    {!onlyJoined && category !== "Athletes" && category !== "Cities" && <section className="fc-section fc-community-teams"><div className="fc-section-title"><h2>Teams</h2><span className="fc-free-chip">Free</span></div>
      <div className="fc-filter-tabs fc-league-tabs" role="tablist" aria-label="Leagues">{["All", ...GROUP_LEAGUES].map(l => <Button key={l} variant="outline" role="tab" aria-selected={league === l} className={league === l ? "fc-filter-selected" : ""} onClick={() => { setLeague(l); setTeamLimit(18); }}>{l}</Button>)}</div>
      <div className="fc-group-list fc-community-team-list">{teams.slice(0, teamLimit).map(t => <TeamRow key={t.id} team={t} />)}{!teams.length && <p className="fc-muted">No teams match.</p>}</div>
      {teams.length > teamLimit && <Button variant="outline" className="fc-community-more" onClick={() => setTeamLimit(teamLimit + 30)}>Show more teams</Button>}
      <p className="fc-muted fc-community-count">Showing {Math.min(teamLimit, teams.length)} of {teams.length} · College included</p>
      <Button variant="outline" asChild><Link to="/teams">Explore all team profiles<ArrowUpRight size={14} /></Link></Button><p className="fc-fixture-label">Team follows are separate from community joins · session-only preview.</p></section>}
  </>;
}
export function CirclePage({ id }: { id: string }) {
  const p = useFanCirclePreview(); const allCircles: TeamCommunity[] = [...PREVIEW_CIRCLES, ...p.createdCircles]; const circle = allCircles.find(c => c.id === id); const [tab, setTab] = useState("Posts");
  if (!circle) return <EmptyState title="Circle unavailable" text="This community isn’t connected yet." />;
  return <><div className="fc-cover"><img src={circle.image} alt="Community fans" /></div><section className="fc-circle-intro"><h1>{circle.name}</h1><div className="fc-team-tags">{(circle.teamIds ?? COMMUNITY_TEAM_IDS[id] ?? []).map(teamId => { const team = TEAM_PROFILES.find(t => t.id === teamId); return team ? <Link to="/teams/$id" params={{ id: teamId }} key={teamId}>{team.name}<ArrowUpRight size={12} /></Link> : null; })}</div><p className="fc-meta"><Globe size={16} />Public circle <span>·</span> Members pending</p><p>{circle.description}</p><div className="fc-actions"><JoinButton id={id} /><ShareButton title={circle.name} path={`/circles/${id}`} label="Share circle" /></div><small className="fc-fixture-label">Sample community · organizer and moderators pending connection</small></section><div className="fc-line-tabs" role="tablist" aria-label="Circle sections">{["Posts", "Chat", "Events", "Members"].map(t => <Button variant="ghost" role="tab" aria-selected={tab === t} className={tab === t ? "fc-active" : ""} onClick={() => setTab(t)} key={t}>{t}</Button>)}</div>{tab === "Chat" ? <CircleChat id={id} name={circle.name} /> : tab === "Posts" ? <><Composer circleId={id} />{PREVIEW_POSTS.filter(post => post.circleId === id).map(post => <PostCard key={post.id} post={post} />)}</> : tab === "Events" ? <section className="fc-section"><WatchPartyCard /><Button variant="outline" asChild><Link to="/watch-parties/new"><Plus />Plan a watch party</Link></Button></section> : <EmptyState title="Your community, together" text="Real members and moderator roles will appear after the company backend connects." />}<section className="fc-section"><InviteControls title={circle.name} path={`/circles/${id}`} /></section></>;
}
export function WatchPartyCard() { return <article className="fc-watch-card"><img src={PREVIEW_CIRCLES[0]?.image} alt="Game-day fans" /><div><p className="fc-eyebrow">FAN-ORGANIZED · DESIGN PREVIEW</p><h3>Cowboys Watch Party</h3><p><MapPin size={14} />Chicago · venue not confirmed</p><small>Game time, capacity and booking terms pending</small><Button variant="outline" asChild><Link to="/watch-parties/$id" params={{ id: "preview-cowboys-watch-party" }}>View watch party<ArrowUpRight /></Link></Button></div></article>; }