import { expect, it } from "vitest";
import { shareTargets } from "@/lib/fancircle/shareTargets";

it("builds a share link for each app carrying the page address", () => {
  const url = "https://fancircle.example/teams/team-byu-cougars?tab=Posts", title = "BYU & friends";
  const targets = shareTargets(title, url);
  const by = (id: string) => targets.find(t => t.id === id);
  expect(by("whatsapp")?.href).toBe(`https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`);
  expect(by("facebook")?.href).toContain(encodeURIComponent(url));
  expect(by("email")?.href?.startsWith("mailto:?subject=BYU%20%26%20friends")).toBe(true);
  expect(by("messages")?.href?.startsWith("sms:")).toBe(true);
  for (const t of targets) if (t.href) expect(t.href).toContain(encodeURIComponent(url));
});

it("copies the link instead for apps with no share link", () => {
  const targets = shareTargets("x", "https://a.b");
  expect(targets.filter(t => !t.href).map(t => t.id)).toEqual(["instagram", "tiktok"]);
});
