import { beforeEach, describe, expect, it, vi } from "vitest";
import { cameFrom } from "@/lib/fancircle/ai/brain";
import { forgetFeed, loadStandings, parseGame, parseInjuries, parseNews, parseStandings } from "@/lib/fancircle/ai/insight";
import { findDays, planFor } from "@/lib/fancircle/ai/intent";
import { callThem, forget, forgetAll, keepChat, memory, memoryCommand, readMemory, remember, restoreMemory, setMemory } from "@/lib/fancircle/ai/memory";
vi.mock("@/lib/fancircle/ai/brain.functions", () => ({ aiStep: vi.fn() }));

const NOW = Date.parse("2026-12-23T17:00:00Z");
const entry = (name: string, seed: string, total: string) => ({ team: { displayName: name, abbreviation: "X", logos: [{ href: "l" }] }, stats: [{ type: "playoffseed", displayValue: seed }, { type: "total", displayValue: total }, { type: "gamesbehind", displayValue: "-" }, { type: "streak", displayValue: "W2" }] });
describe("live facts from the feed", () => {
  it("orders standings by place, reads nested conferences and leaves out what the feed marks empty", () => {
    const g = parseStandings({ children: [{ name: "East", standings: { entries: [entry("Bucks", "2", "5-26"), entry("Knicks", "1", "24-6")] } }, { name: "Belt", children: [{ name: "Belt East", standings: { entries: [entry("A", "1", "9-3")] } }] }] });
    expect(g.map(x => x.name)).toEqual(["East", "Belt East"]); expect(g[0]!.rows.map(r => [r.place, r.team, r.record])).toEqual([[1, "Knicks", "24-6"], [2, "Bucks", "5-26"]]); expect(g[0]!.rows[0]).not.toHaveProperty("behind");
  });
  it("keeps written stories, team ones first, and only real ESPN links", () => {
    const story = (headline: string, teams: number, href = "https://www.espn.com/a", type = "Story") => ({ type, headline, description: "d", published: "2026-12-23T12:00:00Z", links: { web: { href } }, categories: Array.from({ length: teams }, () => ({ type: "team" })) });
    expect(parseNews({ articles: [story("Everyone", 30), story("Clip", 1, undefined, "Media"), story("Ours", 2), story("Odd", 1, "javascript:alert(1)")] }, true).map(n => n.title)).toEqual(["Ours", "Everyone"]);
  });
  it("reads one team's injuries and a finished game's leaders", () => {
    expect(parseInjuries({ injuries: [{ displayName: "Atlanta Hawks", injuries: [{ status: "Out", date: "2026-12-19", shortComment: "Achilles", athlete: { displayName: "Aaron Wiggins" } }] }] }, "atlanta hawks")).toEqual([{ player: "Aaron Wiggins", status: "Out", note: "Achilles", at: "2026-12-19" }]);
    const side = (n: string, homeAway: string, score: string) => ({ homeAway, score, team: { displayName: n }, linescores: [{ displayValue: "21" }] });
    const g = parseGame({ header: { competitions: [{ status: { type: { state: "post", shortDetail: "Final" } }, competitors: [side("Wizards", "home", "109"), side("Raptors", "away", "102")] }] }, leaders: [{ team: { displayName: "Raptors" }, leaders: [{ displayName: "Points", leaders: [{ displayValue: "40", athlete: { displayName: "Immanuel Quickley" } }] }] }], article: { description: "— Wizards won." } });
    expect(g).toMatchObject({ title: "Raptors at Wizards", score: "Wizards 109, Raptors 102", recap: "Wizards won.", leaders: [{ player: "Immanuel Quickley", line: "40" }] }); expect(parseGame({})).toBeNull();
  });
  it("shares one request, and tries again after a failure", async () => {
    forgetFeed(); const f = vi.fn().mockResolvedValueOnce(new Response("", { status: 503 })).mockImplementation(async () => new Response("{}")); vi.stubGlobal("fetch", f);
    await expect(loadStandings("NBA")).rejects.toThrow("isn't answering"); await Promise.all([loadStandings("NBA"), loadStandings("NBA")]); expect(f).toHaveBeenCalledTimes(2); vi.unstubAllGlobals();
  });
  it.each([["Bulls injuries", "injuries"], ["NBA standings", "standings"], ["any Cowboys news", "news"], ["did the Bulls win last night", "results"], ["when do the Bulls play next", null]])("knows what %s is about", (text, about) => { const p = planFor(text, NOW, []); expect(p.about).toBe(about); expect(p.agents).toEqual(["sports"]); });
  it("reads yesterday", () => { expect(findDays("scores from last night", NOW)[0]?.key).toBe("2026-12-22"); });
  it("knows the page the fan came from", () => { expect(cameFrom("/teams/team-chicago-bulls", [])).toContain("Chicago Bulls team page"); expect(cameFrom("/profile", [])).toBe(""); });
});

describe("memory", () => {
  beforeEach(() => { localStorage.clear(); setMemory(true); forgetAll(); });
  it("survives a new visit, replaces instead of repeating, and forgets on request", () => {
    const a = remember("Sits in section 112"); remember("sits in section 112"); expect(memory().facts).toHaveLength(1);
    const b = remember("Sits in section 118 now", a.id); callThem("Kris"); restoreMemory(); expect(memory()).toMatchObject({ name: "Kris", facts: [{ text: "Sits in section 118 now" }] });
    forget(b.id); expect(memory().facts).toEqual([]); forgetAll(); restoreMemory(); expect(memory().name).toBe("");
  });
  it("never keeps codes or long numbers", () => { for (const t of ["My password is hunter2", "Call me at (312) 555-0199", "card 4111 1111 1111 1111"]) expect(() => remember(t)).toThrow("too private"); keepChat([{ ask: "my pin code is 1", say: "ok" }]); expect(memory().chat).toEqual([]); });
  it("saves nothing while off", () => { setMemory(false); expect(() => remember("Likes wings")).toThrow("turned off"); keepChat([{ ask: "a", say: "b" }]); expect(memory().chat).toEqual([]); });
  it("copes with damaged storage", () => { expect(readMemory("{bad").facts).toEqual([]); expect(readMemory('{"facts":[null,{"id":"m1","text":"ok"}],"chat":"x"}').facts).toHaveLength(1); });
  it("works in plain words without the language model", () => { expect(memoryCommand("call me Kris")).toContain("Kris"); expect(memoryCommand("remember that I love wings")).toContain("Got it"); expect(memoryCommand("what do you remember about me?")).toContain("love wings"); expect(memoryCommand("remember my password is abc")).toContain("too private"); expect(memoryCommand("forget everything")).toContain("forgotten"); expect(memoryCommand("Bulls tickets")).toBeNull(); });
});
