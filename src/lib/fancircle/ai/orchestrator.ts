// The built-in rules: instant answers for the starter buttons, and for everything when no language model is set up (see brain.ts).
// Reads the request, asks the right agents together and joins up what they say.
import { NO_TOPIC, planFor } from "./intent";
import { inviteBlock, RUN } from "./agents";
import { AGENTS, type AgentId, type Block, type Services, type Topic } from "./types";

export type Reply = { say: string; blocks: Block[]; ok: boolean; agents: AgentId[]; topic: Topic };
export const STARTERS = [
  { id: "plan", label: "Plan game day", ask: "Plan my game day" },
  { id: "tickets", label: "Find tickets", ask: "Find tickets" },
  { id: "circle", label: "Find my circle", ask: "Find my circle" },
  { id: "host", label: "Host an event", ask: "Host an event" },
] as const;
const SMALL_TALK: [RegExp, string][] = [
  [/^\s*(hi|hey|hello|yo|sup|good (morning|afternoon|evening))\b/i, "Hey, fan! Tell me a team, a city or a day, and I'll find the fun."],
  [/\b(thanks|thank you|appreciate it|love it|perfect|awesome)\b/i, "Anytime. Enjoy the game!"],
  [/\b(what can you do|help|who are you|how do you work)\b/i, "I can plan your game day, find tickets and watch parties, check scores, find your circle and help you host. I'll always ask before anything is booked, bought or sent."],
];
/** What to ask next, from what was just shown. */
export function followUps(agents: AgentId[], topic: Topic): string[] {
  const it = topic.team ? "the " + topic.team.name : null, out: string[] = [];
  if (!agents.includes("tickets")) out.push(it ? `Tickets for ${it}` : "Find tickets");
  if (!agents.includes("parties") && !agents.includes("host")) out.push(topic.city ? `Watch parties in ${topic.city}` : "Watch parties near me");
  if (!agents.includes("planner")) out.push("Plan the whole day");
  if (!agents.includes("community")) out.push(it ? `Find ${topic.team!.name} fans` : "Find my circle");
  return out.slice(0, 3);
}

export async function respond(text: string, last: Topic, s: Services, onAgents: (agents: AgentId[]) => void = () => undefined): Promise<Reply> {
  const plan = planFor(text, s.now, s.fan.teams, last);
  if (!plan.agents.length) {
    if (plan.invite) return { say: "Here's an invite you can send. It only goes out when you share it.", blocks: [inviteBlock(plan, null)], ok: true, agents: ["host"], topic: plan.topic };
    const chat = SMALL_TALK.find(([re]) => re.test(text));
    return { say: chat?.[1] ?? "I'm not sure what you're after yet. Try naming a team, a city or a day.", blocks: [{ kind: "ideas", title: "Try asking", ideas: ["Plan my game day", "What games are on today?", `Watch parties in ${s.fan.city}`] }], ok: !!chat, agents: [], topic: last === NO_TOPIC ? NO_TOPIC : last };
  }
  onAgents(plan.agents);
  const done = await Promise.all(plan.agents.map(async id => { try { return await RUN[id](plan, s); } catch { return { agent: id, ok: false, blocks: [] as Block[], say: `${AGENTS[id].name} couldn't finish. Try again in a moment.` }; } }));
  const blocks = done.flatMap(r => r.blocks);
  if (plan.invite && !blocks.some(b => b.kind === "invite")) blocks.push(inviteBlock(plan, blocks.flatMap(b => b.kind === "games" || b.kind === "tickets" ? b.games : [])[0] ?? null));
  // Several agents may each add suggestions; one row is enough, and it goes last.
  const ideas = [...new Set(blocks.flatMap(b => b.kind === "ideas" ? b.ideas : []))], shown = blocks.filter(b => b.kind !== "ideas");
  const next = ideas.length ? ideas : followUps(plan.agents, plan.topic);
  return { say: done.map(r => r.say).join(" "), blocks: [...shown, { kind: "ideas", title: "Next", ideas: next.slice(0, 3) }], ok: done.some(r => r.ok), agents: plan.agents, topic: plan.topic };
}
