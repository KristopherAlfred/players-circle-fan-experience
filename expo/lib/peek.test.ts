import { describe, expect, it } from "bun:test";
import { peekFrom } from "./peek";

describe("peekFrom", () => {
  it("splits a spoken label into a title and details, lifting a Sample mark out as the tag", () => {
    expect(
      peekFrom({
        label: "Sample watch party. Chiefs Kingdom Night, Tom's Watch Bar, Sat · 7 PM",
        role: "link",
        words: () => [],
      }),
    ).toEqual({
      title: "Chiefs Kingdom Night, Tom's Watch Bar, Sat · 7 PM",
      tag: "Sample watch party",
      lines: [],
      action: "Open",
    });
  });
  it("falls back to the words inside the button, and shows nothing for a button that says nothing", () => {
    expect(peekFrom({ words: () => ["See All"] })?.title).toBe("See All");
    expect(peekFrom({ words: () => [] })).toBeNull();
  });
});
