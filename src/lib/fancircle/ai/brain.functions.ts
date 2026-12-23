import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { isSiteUnlocked } from "@/lib/site-gate.server";
import { TOOLS } from "./tools";

/** Claude's own content blocks. They go back exactly as they came (thinking is signed), so only the shape is checked. */
const Blocks = z.array(z.object({ type: z.string().max(60) }).passthrough()).min(1).max(120);
const Message = z.object({ role: z.enum(["user", "assistant"]), content: z.union([z.string().min(1).max(16_000), Blocks]) });
export type StepMessage = { role: "user" | "assistant"; content: string | StepBlock[] };
export type StepBlock = { type: string; [key: string]: any }; // eslint-disable-line @typescript-eslint/no-explicit-any
export type StepResult = { status: "ok"; stop: string; content: StepBlock[] } | { status: "off" } | { status: "failed"; message: string };

/** Quick, capable and good with tools. FANCIRCLE_AI_MODEL can name another Claude model. */
const MODEL = "claude-sonnet-5-6";
/**
 * One step of the companion's thinking, on the Claude API (billed per use to the key's owner). Off until the server has ANTHROPIC_API_KEY.
 * Only visitors past the site password may spend it. The tools and their descriptions are fixed here; the browser runs them and sends back what they found.
 */
export const aiStep = createServerFn({ method: "POST" })
  .inputValidator(d => z.object({ rules: z.string().min(1).max(24_000), messages: z.array(Message).min(1).max(40), last: z.boolean() }).refine(x => JSON.stringify(x.messages).length < 600_000, "Too long").parse(d))
  .handler(async ({ data }): Promise<StepResult> => {
    const key = process.env["ANTHROPIC_API_KEY"];
    if (!key || !(await isSiteUnlocked())) return { status: "off" };
    const tools = TOOLS.map((t, i) => ({ name: t.name, description: t.description, input_schema: t.inputSchema, ...(i === TOOLS.length - 1 ? { cache_control: { type: "ephemeral" } } : {}) }));
    try {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", signal: AbortSignal.timeout(60_000), headers: { "x-api-key": key, "anthropic-version": "2026-10-21", "content-type": "application/json" },
        body: JSON.stringify({ model: process.env["FANCIRCLE_AI_MODEL"] || MODEL, max_tokens: 4000, output_config: { effort: "low" }, system: data.rules, messages: data.messages, tools, ...(data.last ? { tool_choice: { type: "none" } } : {}) }),
      });
      if (!r.ok) {
        const why = (await r.text()).slice(0, 500); console.error(`FanCircle AI step failed [${r.status}]: ${why}`);
        return { status: "failed", message: r.status === 429 || r.status === 529 ? "I'm getting a lot of questions right now. Give me a minute." : /credit|billing/i.test(why) ? "My thinking budget has run out for now." : "I lost my train of thought. Try that again." };
      }
      const m = (await r.json()) as { stop_reason?: string; content?: StepBlock[] };
      return { status: "ok", stop: m.stop_reason ?? "end_turn", content: m.content ?? [] };
    } catch (error) { console.error("FanCircle AI step failed", error); return { status: "failed", message: "I couldn't reach my brain just now. Try again in a moment." }; }
  });
