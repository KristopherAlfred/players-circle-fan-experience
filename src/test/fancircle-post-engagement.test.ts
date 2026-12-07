import { beforeEach, describe, expect, it } from "vitest";
import { addComment, engagementState, MAX_COMMENT_LENGTH, resetEngagement, toggleLike, toggleSave } from "@/lib/fancircle/postEngagement";

describe("feed post reactions", () => {
  beforeEach(() => resetEngagement());

  it("likes and saves toggle per post", () => {
    toggleLike("a"); toggleSave("b");
    expect(engagementState().liked).toEqual({ a: true });
    expect(engagementState().saved).toEqual({ b: true });
    toggleLike("a");
    expect(engagementState().liked).toEqual({});
  });

  it("keeps comments per post, ignores blank ones and caps their length", () => {
    expect(addComment("a", "   ")).toBe(false);
    expect(addComment("a", "  What a finish!  ")).toBe(true);
    addComment("a", "x".repeat(MAX_COMMENT_LENGTH + 50));
    const list = engagementState().comments["a"] ?? [];
    expect(list.map(c => c.text.length)).toEqual([14, MAX_COMMENT_LENGTH]);
    expect(engagementState().comments["b"]).toBeUndefined();
  });
});
