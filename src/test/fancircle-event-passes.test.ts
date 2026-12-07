import { describe, expect, it } from "vitest";
import { canHavePreviewPass, previewPassPayload } from "@/lib/fancircle/eventPasses";

describe("event registration pass previews", () => {
  it("issues a visual QR pass only for Going previews", () => {
    expect(canHavePreviewPass("going")).toBe(true);
    expect(canHavePreviewPass("waitlist")).toBe(false);
    expect(canHavePreviewPass("none")).toBe(false);
  });
  it("uses a canonical preview payload without personal or ticket data", () => {
    expect(previewPassPayload("team-party-team-baylor-bears")).toBe("fancircle://preview-pass/v1/team-party-team-baylor-bears");
    expect(previewPassPayload("team party/test")).toBe("fancircle://preview-pass/v1/team%20party%2Ftest");
  });
});
