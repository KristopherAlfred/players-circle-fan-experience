import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUp, CalendarCheck2, CalendarDays, Mic, Orbit, Palette, RotateCcw, Square, Ticket, Users, Volume2 } from "lucide-react";
import { companionCommand, feel, live, move, say as announce, setPrefs, useCompanion, type CompanionCommand } from "@/lib/fancircle/ai/companion";
import { teamLine } from "@/lib/fancircle/ai/favoriteTeam";
import { answerLocally, FRESH, type Thread } from "@/lib/fancircle/ai/local";
import { STARTERS } from "@/lib/fancircle/ai/orchestrator";
import { canThink, converse, Offline, type Said } from "@/lib/fancircle/ai/brain";
import { loadDay, loadGameFacts, loadInjuries, loadNews, loadStandings } from "@/lib/fancircle/ai/insight";
import { keepChat, useMemory, wipeCount } from "@/lib/fancircle/ai/memory";
import type { Hands } from "@/lib/fancircle/ai/tools";
import type { Block, Services } from "@/lib/fancircle/ai/types";
import { canSpeak, listen, quiet, speak, type Listening } from "@/lib/fancircle/ai/voice";
import { feedLeagues, NO_INTERESTS, useFanInterests } from "@/lib/fancircle/fanInterests";
import { callName } from "@/lib/fancircle/ai/names";
import { loadScores, loadUpcomingGames, type ScoreGame } from "@/lib/fancircle/scores";
import { teamById, type TeamProfile } from "@/lib/fancircle/teamCatalog";
import { allPreviewCircles } from "@/lib/fancircle/teamContent";
import { loadTeamSchedule } from "@/lib/fancircle/teamSchedule";
import { ticketSearchDays } from "@/lib/fancircle/tickets";
import { nearMe } from "@/lib/fancircle/fanLocation";
import { canFindPlaces, findPlaces, findVenues } from "@/lib/fancircle/venues.functions";
import { useFanCirclePreview } from "../PreviewContext";
import { Blocks } from "./Blocks";
import { usePaint } from "./CompanionLayer";
import { CompanionSettings } from "./CompanionSettings";
import { useTeamGame } from "./useFavoriteTeam";

type Turn = { id: number; ask: string; doing: string[]; say: string; blocks: Block[]; done: boolean };
const ICONS = { plan: CalendarDays, tickets: Ticket, circle: Users, host: CalendarCheck2 } as const;
const DID: Record<CompanionCommand, string> = { wink: "How's that?", lap: "Watch this!", roam: "I'm coming with you. Open any page and I'll be there.", rest: "Back home. I'll stay right here.", bounce: "Let's go!" };
const pause = (ms: number) => new Promise(done => setTimeout(done, ms));

let kept: { turns: Turn[]; thread: Thread } = { turns: [], thread: FRESH };
/** After "forget everything", earlier turns stay on screen but are never saved or sent again. */
let clean = { wipes: 0, from: 0 };
const unforgotten = (turns: Turn[], next: number) => { if (wipeCount() !== clean.wipes) clean = { wipes: wipeCount(), from: next }; return turns.filter(t => t.id >= clean.from); };
export function FanCircleAI() {
  const p = useFanCirclePreview(), interests = useFanInterests() ?? NO_INTERESTS, { state, prefs, flying } = useCompanion(), paint = usePaint(), today = useTeamGame(), mem = useMemory();
  const team = prefs.teamId ? teamById(prefs.teamId) : undefined;
  const [turns, setTurns] = useState<Turn[]>(() => kept.turns.map(t => ({ ...t, done: true }))), [text, setText] = useState(""), [mic, setMic] = useState<"off" | "on">("off"), [partial, setPartial] = useState(""), [problem, setProblem] = useState(""), [settings, setSettings] = useState(false);
  const thread = useRef<Thread>(kept.thread), slot = useRef<HTMLDivElement>(null), log = useRef<HTMLDivElement>(null), bars = useRef<HTMLSpanElement>(null), ear = useRef<Listening | null>(null), next = useRef(Math.max(0, ...kept.turns.map(t => t.id)) + 1), alive = useRef(true), busy = useRef(false);
  const search = useServerFn(findVenues), look = useServerFn(findPlaces), ready = useServerFn(canFindPlaces), navigate = useNavigate(), stop = useRef<AbortController | null>(null);
  const turnsNow = useRef(turns); turnsNow.current = turns;
  useEffect(() => { kept = { turns, thread: thread.current }; if (turns.length && turns.every(t => t.done)) keepChat(unforgotten(turns, next.current)); }, [turns]);
  useEffect(() => { alive.current = true; live.slot = slot.current; const hello = setTimeout(() => { if (!kept.turns.length) feel("greeting", 2200); else feel("idle"); }, 350); return () => { alive.current = false; clearTimeout(hello); live.slot = null; stop.current?.abort(); ear.current?.cancel(); quiet(); feel("idle"); }; }, []);

  const fanTeams = useMemo(() => { const own = [team?.name, ...p.followedTeams.map(id => teamById(id)?.name)].filter((n): n is TeamProfile["name"] => !!n); return own.length ? [...new Set(own)] : p.profile.teams; }, [team, p.followedTeams, p.profile.teams]);
  const services = useCallback((): Services => ({
    now: Date.now(), fan: { city: p.watchPartyCity, teams: fanTeams, leagues: feedLeagues(interests).mine },
    scores: loadScores, upcoming: () => loadUpcomingGames(ticketSearchDays(Date.now())), schedule: t => loadTeamSchedule(t.sourceUrl), venues: (city, query) => search({ data: { city, query } }), circles: () => allPreviewCircles(p.createdCircles),
    places: ask => look({ data: ask }), canPlace: () => ready(), here: nearMe,
    day: loadDay, standings: loadStandings, news: loadNews, injuries: loadInjuries, game: loadGameFacts,
  }), [p.watchPartyCity, p.createdCircles, fanTeams, interests, search, look, ready]);

  // Always the latest render's app state: a conversation can outlast several renders.
  const now = useRef({ p, prefs, services, team }); now.current = { p, prefs, services, team };
  const answer = useCallback(async (words: string, how: { aloud?: boolean } = {}) => {
    const ask = words.trim(); if (!ask || busy.current) return; busy.current = true; quiet(); setProblem(""); setText("");
    const id = next.current++, before = turnsNow.current; setTurns(list => [...list.slice(-11), { id, ask, doing: [], say: "", blocks: [], done: false }]);
    const patch = (change: (t: Turn) => Partial<Turn>) => { if (alive.current) setTurns(list => list.map(t => t.id === id ? { ...t, ...change(t) } : t)); };
    const finish = (line: string, blocks: Block[] | null, mood: () => void) => {
      if (!alive.current) return; busy.current = false; stop.current = null; patch(t => ({ say: line, done: true, ...(blocks ? { blocks } : {}), doing: t.doing }));
      if (how.aloud && now.current.prefs.voice && canSpeak() && line) { feel("speaking"); speak(line, () => { if (alive.current) feel("idle"); }); } else mood();
    };
    const good = () => feel("success", 1700), lost = () => feel("error", 3200);
    const command = companionCommand(ask);
    if (command) { if (command === "roam") setPrefs({ roam: true }); if (command === "rest") setPrefs({ roam: false }); finish(DID[command], null, () => { if (command === "wink" || command === "lap") move(command); else if (command === "bounce" || command === "roam") feel("excited", 2000); else feel("greeting", 1400); }); return; }
    feel("thinking");
    const ctl = new AbortController(); stop.current = ctl; let moved = false, going: string | null = null;
    const { p: app, prefs: likes, services: sources } = now.current, s = sources();
    const hands: Hands = {
      services: s, prefs: likes, mine: { joined: app.joined, followed: app.followedTeams, rsvps: app.eventRsvps, events: app.reservations },
      show: blocks => patch(t => ({ blocks: [...t.blocks, ...blocks].slice(-8) })), doing: label => patch(t => ({ doing: [...t.doing.filter(x => x !== label), label].slice(-3) })),
      setPrefs, move: m => { moved = true; if (m === "bounce") feel("excited", 1600); else move(m); }, toggleCircle: app.toggleJoin, toggleTeam: app.toggleTeamFollow, setCity: app.setWatchPartyCity, open: href => { going = href; },
    };
    const history: Said[] = [...unforgotten(before, id).slice(-6).flatMap((t): Said[] => t.say ? [{ role: "user", content: t.ask }, { role: "assistant", content: t.say }] : []), { role: "user", content: ask }];
    // The built-in mind always answers. A language model, when the server has one, goes first; if it fails, the fan never sees that.
    const local = async () => {
      patch(() => ({ blocks: [], say: "" })); going = null; moved = false;
      const [out] = await Promise.all([answerLocally(ask, hands, thread.current), pause(650)]); if (!alive.current) return;
      if (ctl.signal.aborted) { finish("Okay, I stopped.", null, () => feel("idle")); return; }
      thread.current = out.thread; if (out.next.length) hands.show([{ kind: "ideas", title: "Next", ideas: out.next }]);
      finish(out.say, null, moved || out.mood === "idle" ? () => feel("idle") : out.mood === "lost" ? () => feel("greeting", 1400) : good); await leave(out.say);
    };
    const leave = async (said: string) => { if (!going) return; const href: string = going; await pause(how.aloud ? 1500 : 900); if (alive.current) { void navigate({ to: href }); if (said) announce(said, undefined, 6000); } };
    try {
      if (canThink()) {
        try {
          const today = await s.scores().catch(() => [] as ScoreGame[]), out = await converse(history, hands, today, line => patch(() => ({ say: line })), ctl.signal); if (!alive.current) return;
          if (out.next.length) hands.show([{ kind: "ideas", title: "Next", ideas: out.next }]);
          finish(out.say || "Done!", null, moved ? () => feel("idle") : good); await leave(out.say); return;
        } catch (e) { if (ctl.signal.aborted) throw e; if (!(e instanceof Offline)) console.error("FanCircle AI is answering with its built-in mind", e); }
      }
      await local();
    } catch (e) {
      if (!alive.current) return;
      if (ctl.signal.aborted) { finish("Okay, I stopped.", null, () => feel("idle")); return; }
      console.error("FanCircle AI", e); finish("The sports feed isn't answering right now. Give it a moment and ask me again.", [{ kind: "ideas", title: "Next", ideas: [ask] }], lost);
    }
  }, [navigate]);

  const talk = () => {
    if (mic === "on") { ear.current?.stop(); return; }
    quiet(); setProblem(""); setPartial(""); setMic("on"); feel("listening");
    ear.current = listen({
      partial: setPartial, final: words => { if (alive.current) void answer(words, { aloud: true }); }, problem: message => { if (alive.current) { setProblem(message); feel("error", 3600); } },
      end: () => { if (!alive.current) return; setMic("off"); setPartial(""); feel("idle"); ear.current = null; },
      bands: levels => { const list = bars.current?.children; if (list) levels.forEach((v, i) => { const bar = list[i]; if (bar instanceof HTMLElement) bar.style.transform = `scaleY(${(.16 + v * .84).toFixed(3)})`; }); },
    });
    if (!ear.current) setMic("off");
  };
  const send = (e: FormEvent) => { e.preventDefault(); void answer(text); };
  const started = turns.length > 0, last = turns[turns.length - 1];
  useEffect(() => { const el = log.current; if (!el || !last) return; const row = el.querySelector<HTMLElement>(`[data-turn="${last.id}"]`); if (row) el.scrollTo({ top: row.offsetTop - 8, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, [last?.id, last?.done]); // eslint-disable-line react-hooks/exhaustive-deps
  const again = () => { quiet(); stop.current?.abort(); next.current++; ear.current?.cancel(); thread.current = FRESH; busy.current = false; setTurns([]); keepChat([]); setProblem(""); feel("greeting", 1800); };
  const game: ScoreGame | undefined = today.teamId === prefs.teamId ? today.game : undefined;

  return <div className="fc-ai" data-started={started || settings || undefined} data-flying={flying || undefined} style={paint}>
    <div className="fc-ai-tools">
      <button type="button" onClick={() => setSettings(true)} aria-label={team ? `Your team: ${team.name}. Change it` : "Pick your team"}><Palette aria-hidden="true" />{team ? callName(team.name) : "Pick your team"}</button>
      {started ? <button type="button" onClick={again}><RotateCcw aria-hidden="true" />Start over</button> : <button type="button" onClick={() => move("lap")} disabled={flying}><Orbit aria-hidden="true" />Fly</button>}
    </div>
    <div className="fc-ai-stage"><div ref={slot} className="fc-ai-orb" data-state={state} /></div>
    {!started && !settings && <div className="fc-ai-hello"><h1>Hey, {mem.on && mem.name ? mem.name : "fan"}.</h1><p>What’s the game plan?</p>{team && today.status !== "off" && today.status !== "loading" && (game ? <Link to="/games/$league/$id" params={{ league: game.league, id: game.eventId }} className="fc-ai-today" data-live={game.state === "in" || undefined}>{teamLine(game, team.name)}</Link> : <span className="fc-ai-today">{today.status === "error" ? "Scores aren’t loading right now." : teamLine(undefined, team.name)}</span>)}</div>}
    {!started && !settings && mem.on && mem.chat.length > 0 && <button type="button" className="fc-ai-resume" onClick={() => { setTurns(mem.chat.map(t => ({ id: next.current++, ask: t.ask, doing: [], say: t.say, blocks: [], done: true }))); }}>Pick up where we left off</button>}
    <div className="fc-ai-log" ref={log} role="log" aria-live="polite" aria-label="Conversation" hidden={!started && !settings}>
      {turns.map(t => <article key={t.id} data-turn={t.id}>
        <p className="fc-ai-you">{t.ask}</p>
        {t.say ? <div className="fc-ai-say" data-writing={!t.done || undefined}><p>{t.say}</p>{t.done && canSpeak() && t.id === last?.id && <button type="button" aria-label="Read this aloud" onClick={() => { feel("speaking"); speak(t.say, () => { if (alive.current) feel("idle"); }); }}><Volume2 /></button>}</div>
          : !t.done && <ul className="fc-ai-working">{(t.doing.length ? t.doing : ["Thinking"]).map(x => <li key={x}>{x}…</li>)}</ul>}
        <Blocks blocks={t.id === last?.id ? t.blocks : t.blocks.filter(b => b.kind !== "ideas")} onAsk={words => { void answer(words); }} />
      </article>)}
    </div>
    <div className="fc-ai-dock">
      {problem && <p className="fc-ai-problem" role="alert">{problem}</p>}
      <form className="fc-ai-bar" data-mic={mic} onSubmit={send}>
        {mic === "on" ? <output className="fc-ai-heard" aria-live="polite">{partial || "I’m listening…"}</output> : <input value={text} onChange={e => setText(e.target.value)} placeholder={started ? "Ask anything else" : "Ask FanCircle AI"} aria-label="Ask FanCircle AI" maxLength={400} enterKeyHint="send" autoComplete="off" />}
        <span className="fc-ai-bars" ref={bars} aria-hidden="true"><i /><i /><i /><i /><i /></span>
        {last && !last.done && mic === "off" && stop.current ? <button type="button" className="fc-ai-mic" aria-label="Stop" onClick={() => stop.current?.abort()}><Square /></button> : text.trim() && mic === "off" ? <button type="submit" className="fc-ai-mic" aria-label="Send"><ArrowUp /></button> : <button type="button" className="fc-ai-mic" aria-pressed={mic === "on"} aria-label={mic === "on" ? "Stop listening" : "Talk to FanCircle AI"} onClick={talk}>{mic === "on" ? <Square /> : <Mic />}</button>}
      </form>
      {!started && <div className="fc-ai-starters">{STARTERS.map(s => { const Icon = ICONS[s.id]; return <button key={s.id} type="button" onClick={() => { void answer(s.ask); }}><Icon aria-hidden="true" />{s.label}</button>; })}</div>}
    </div>
    {settings && <CompanionSettings followed={p.followedTeams} onClose={() => setSettings(false)} />}
  </div>;
}
