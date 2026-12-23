import { beforeEach, describe, expect, it, vi } from "vitest";
const aiStep = vi.hoisted(() => vi.fn());
vi.mock("@/lib/fancircle/ai/brain.functions", () => ({ aiStep }));
import { converse, Offline, rulesFor, setBrain, splitNext } from "@/lib/fancircle/ai/brain";
import { DEFAULT_PREFS } from "@/lib/fancircle/ai/companion";
import { TOOLS, useTool as runTool, type Hands } from "@/lib/fancircle/ai/tools";
import type { Block } from "@/lib/fancircle/ai/types";
import type { ScoreGame } from "@/lib/fancircle/scores";

const game: ScoreGame = { id: "NBA-1", eventId: "1", league: "NBA", state: "pre", detail: "", date: "2026-12-26T01:00:00Z", venue: "United Center", city: "Chicago, IL", home: { abbr: "CHI", name: "Chicago Bulls", score: "0" }, away: { abbr: "NYK", name: "New York Knicks", score: "0" } };
let shown: Block[] = [];
const hands = (over: Partial<Hands> = {}): Hands => ({ services: { now: Date.parse("2026-12-23T17:00:00Z"), fan: { city: "Chicago", teams: ["Chicago Bulls"], leagues: [] }, scores: async () => [], upcoming: async () => [game], schedule: async () => [], venues: async () => ({ ok: false, venues: [] }), circles: () => [{ id: "c1", name: "Bulls Circle", category: "", description: "", image: "" }], places: async () => ({ ok: false, venues: [] }), canPlace: async () => true, here: () => null, day: async () => [], standings: async () => [], news: async () => [], injuries: async () => null, game: async () => null }, prefs: DEFAULT_PREFS, mine: { joined: [], followed: [], rsvps: {}, events: [] }, show: b => { shown.push(...b); }, doing: vi.fn(), setPrefs: vi.fn(), move: vi.fn(), toggleCircle: vi.fn(), toggleTeam: vi.fn(), setCity: vi.fn(), open: vi.fn(), ...over });
const talk = (h: Hands, onText = vi.fn()) => converse([{ role: "user", content: "hi" }], h, [game], onText, new AbortController().signal);
const call = (name: string, input: unknown, id = "a") => ({ type: "tool_use", id, name, input });
const step = (stop: string, ...content: unknown[]) => ({ status: "ok", stop, content });
const words = (text: string, citations?: unknown[]) => ({ type: "text", text, ...(citations ? { citations } : {}) });
beforeEach(() => { shown = []; aiStep.mockReset(); });

describe("tools", () => {
  it("shows real games and tells the model the same facts", async () => {
    const out = JSON.stringify(await runTool("find_tickets", { team: "Chicago Bulls" }, hands())); expect(shown[0]?.kind).toBe("tickets"); expect(out).toContain("NBA/1"); expect(out).not.toMatch(/\$\d/);
  });
  it("only asks before anything with a consequence", async () => {
    const h = hands(); const party = (await import("@/lib/fancircle/watchParties")).WATCH_PARTIES[1]!;
    await runTool("draft_event", { team: "Chicago Bulls", guests: 12 }, h); await runTool("draft_invite", { message: "You in?" }, h); const out = await runTool("rsvp", { party_id: party.id }, h);
    expect(shown.map(b => b.kind)).toEqual(["host", "invite", "confirm"]); expect(JSON.stringify(out)).toContain("not done");
  });
  it("acts in the app: joins once, recolours, opens real pages only", async () => {
    const h = hands(); await runTool("join_circle", { circle_id: "c1" }, h); expect(h.toggleCircle).toHaveBeenCalledWith("c1");
    const joined = hands({ mine: { joined: ["c1"], followed: [], rsvps: {}, events: [] } }); await runTool("join_circle", { circle_id: "c1" }, joined); expect(joined.toggleCircle).not.toHaveBeenCalled();
    await runTool("customize_companion", { favorite_team: "Dallas Cowboys", fly_with_me: true }, h); expect(h.setPrefs).toHaveBeenCalledWith({ teamId: "team-dallas-cowboys", roam: true });
    await runTool("open_page", { page: "team", id: "Green Bay Packers" }, h); expect(h.open).toHaveBeenCalledWith("/teams/team-green-bay-packers");
    await expect(runTool("open_page", { page: "game", id: "//evil.example" }, h)).rejects.toThrow(); await expect(runTool("open_page", { page: "circle", id: "nope" }, h)).rejects.toThrow(); await expect(runTool("delete_everything", {}, h)).rejects.toThrow();
    await expect(runTool("get_games", { team: "Springfield Isotopes" }, h)).rejects.toThrow("doesn't have a team");
  });
  it("remembers with a card the fan can undo, and shows every meeting with an opponent", async () => {
    await runTool("remember", { fact: "Loves wings" }, hands()); expect(shown).toMatchObject([{ kind: "memory", text: "Loves wings" }]); expect(rulesFor(hands(), [])).toContain("Loves wings");
    await runTool("forget", { id: "everything" }, hands()); expect(rulesFor(hands(), [])).not.toContain("Loves wings");
    const h = hands(); h.services.schedule = async () => [{ id: "7", date: "2026-11-01T01:00:00Z", opponent: "Heat", home: true, state: "post", result: "W 112-104" }, { id: "8", date: "2026-11-03T01:00:00Z", opponent: "Knicks", home: true, state: "post", result: "L 90-91" }];
    expect(await runTool("get_games", { team: "Chicago Bulls", opponent: "Miami Heat" }, h)).toMatchObject({ shown: [{ id: "NBA/7", result: "Chicago Bulls W 112-104" }] });
  });
  it("gives every tool a schema the model can read", () => { expect(new Set(TOOLS.map(t => t.name)).size).toBe(TOOLS.length); for (const t of TOOLS) { expect(t.inputSchema.type).toBe("object"); expect(t.description.length).toBeLessThan(400); } });
});

describe("thinking", () => {
  it("takes suggestions off the end, even half written", () => {
    expect(splitNext("Big night!\nNEXT: Tickets | Find fans")).toEqual({ say: "Big night!", next: ["Tickets", "Find fans"] }); expect(splitNext("Big night!\nNE").say).toBe("Big night!"); expect(splitNext("**Bulls** lead").say).toBe("Bulls lead");
  });
  it("runs tools between steps, returns Claude's blocks untouched and failures as errors, then answers", async () => {
    const thought = { type: "thinking", thinking: "", signature: "sig" };
    aiStep.mockResolvedValueOnce(step("tool_use", thought, call("find_tickets", { team: "Chicago Bulls" }), call("get_games", { team: "Nobody" }, "b"))).mockResolvedValueOnce(step("end_turn", words("Knicks on Friday!\nNEXT: Get tickets")));
    expect(await talk(hands())).toEqual({ say: "Knicks on Friday!", next: ["Get tickets"] });
    const sent = aiStep.mock.calls[1]![0].data.messages; expect(sent[1].content[0]).toEqual(thought); expect(sent[2].role).toBe("user"); expect(sent[2].content.map((r: { tool_use_id: string; is_error?: boolean }) => [r.tool_use_id, !!r.is_error])).toEqual([["a", false], ["b", true]]);
  });
  it("never loops forever", async () => { aiStep.mockResolvedValue(step("tool_use", call("my_fancircle", {}))); await expect(talk(hands())).rejects.toThrow("too many steps"); expect(aiStep).toHaveBeenCalledTimes(8); expect(aiStep.mock.calls[7]![0].data.last).toBe(true); });
  it("says it is offline so the built-in rules can take over", async () => { aiStep.mockResolvedValue({ status: "off" }); await expect(talk(hands())).rejects.toBeInstanceOf(Offline); });
  it("tells the model what is true now and what it must not claim", () => { const r = rulesFor(hands(), [game]); expect(r).toContain("Wednesday, December 23, 2026"); expect(r).toContain("NBA/1"); expect(r).toContain("Nothing is bought"); });
  it("uses another host's model when one is plugged in", async () => { setBrain({ think: async a => { await a.run("move", { how: "wink" }); a.onText("Hey"); return "Hey\nNEXT: a"; } }); const h = hands(), seen = vi.fn(); await talk(h, seen); expect(h.move).toHaveBeenCalledWith("wink"); expect(seen).toHaveBeenCalledWith("Hey"); expect(aiStep).not.toHaveBeenCalled(); });
});
