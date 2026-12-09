import { describe, expect, it } from "vitest";
import { momentKind, pickMoments } from "@/lib/fancircle/feedMoments";

describe("feed moment videos", () => {
  it("sorts headlines into the kinds of videos the feed shows", () => {
    expect(momentKind("Stephen A.: Dak has everything to do with suffering of Cowboys Nation")).toBe("debate");
    expect(momentKind("Nico Collins or Christian Watson: Who should be ranked higher?")).toBe("debate");
    expect(momentKind("Scottie Barnes on tying the Raptors' single-game scoring record")).toBe("athlete");
    expect(momentKind("Kentucky's Lance Heard reacts to season's final Block Party")).toBe("athlete");
    expect(momentKind("'Inside the College Playoff' trailer")).toBe("behind");
    expect(momentKind("Fans storm the field after upset win")).toBe("reaction");
    expect(momentKind("Wemby, Spurs take down Grizzlies to advance to NBA Cup finals")).toBe("trending");
  });
  it("leaves out fantasy tips, full-game reels and roster news", () => {
    expect(momentKind("Jaylen Waddle's Week 14 fantasy preview")).toBeNull();
    expect(momentKind("Boston Celtics vs. Atlanta Hawks: Game Highlights")).toBeNull();
    expect(momentKind("Tyrique Stevenson waived by Bears")).toBeNull();
  });
  it("keeps the mix balanced: at most two of a kind and six in all", () => {
    const debates = Array.from({ length: 5 }, (_, i) => ({ headline: `Is team ${i} a contender?` }));
    expect(pickMoments(debates)).toHaveLength(2);
    const mixed = [...debates, { headline: "A on his big night" }, { headline: "B on his return" }, { headline: "C on his injury" }, { headline: "Fans go wild" }, { headline: "Crowd erupts" }, { headline: "Mic'd up at practice" }, { headline: "Team wins title" }];
    const picked = pickMoments(mixed);
    expect(picked).toHaveLength(6);
    expect(picked.filter(p => p.kind === "athlete")).toHaveLength(2);
  });
});
