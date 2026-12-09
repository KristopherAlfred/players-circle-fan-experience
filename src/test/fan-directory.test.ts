import { describe, expect, it } from "vitest";
import { fanByHandle, searchFans } from "@/lib/fancircle/fanDirectory";

describe("username search", () => {
  it("finds a fan by username, with or without the @ and in any letter case", () => {
    expect(searchFans("jordancourtside").map(f => f.handle)).toEqual(["jordancourtside"]);
    expect(searchFans("@JordanCourt").map(f => f.handle)).toEqual(["jordancourtside"]);
  });
  it("matches part of a username and lists usernames that start with the search first", () => {
    const found = searchFans("da").map(f => f.handle);
    expect(found[0]).toBe("dani_kc");
    expect(found).toContain("jordancourtside");
  });
  it("searches usernames only when the search starts with @", () => {
    expect(searchFans("Walker").map(f => f.handle)).toEqual(["sicem_chris"]);
    expect(searchFans("@Walker")).toEqual([]);
  });
  it("never lists the fan who is searching", () => {
    expect(searchFans("maya", "mayaj")).toEqual([]);
    expect(searchFans("", "@MayaJ").some(f => f.handle === "mayaj")).toBe(false);
  });
  it("returns nothing for a username nobody has", () => {
    expect(searchFans("@nobodyhere")).toEqual([]);
    expect(fanByHandle("nobodyhere")).toBeUndefined();
  });
});
