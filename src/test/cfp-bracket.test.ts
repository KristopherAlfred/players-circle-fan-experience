import { describe, expect, it } from "vitest";
import { cfpRound, cfpSeasonYear } from "@/lib/fancircle/cfpBracket";
describe("CFP bracket", () => {
  it("rolls to the new season each August", () => {
    expect(cfpSeasonYear(new Date(2026, 11, 7))).toBe(2026);
    expect(cfpSeasonYear(new Date(2027, 0, 15))).toBe(2026);
    expect(cfpSeasonYear(new Date(2027, 7, 1))).toBe(2027);
  });
  it("reads playoff rounds and ignores other bowls", () => {
    expect(cfpRound("College Football Playoff Quarterfinal - Rose Bowl")).toBe("Quarterfinal");
    expect(cfpRound("CFP National Championship")).toBe("National Championship");
    expect(cfpRound("Pop-Tarts Bowl")).toBeNull();
  });
});
