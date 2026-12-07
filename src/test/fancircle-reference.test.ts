import { describe, expect, it } from "vitest";
import { illustrativeCapacity } from "@/lib/fancircle/referencePreview";

describe("illustrative watch-party capacity", () => {
  it("uses the requested 45 seats, 32 RSVPs and 13 remaining example", () => {
    expect(illustrativeCapacity()).toEqual({ reserved: 45, rsvps: 32, available: 13 });
  });
  it("reduces sample availability by one when an RSVP preview is selected", () => {
    expect(illustrativeCapacity(true)).toEqual({ reserved: 45, rsvps: 33, available: 12 });
  });
});