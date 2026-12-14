import { describe, expect, it } from "vitest";
import { gameDay, nextReservation, removeReservation, reservationDates, reservationWhen, reservationsOn, saveReservation, type Reservation } from "@/lib/fancircle/reservations";

const table = (id: string, date: string | null): Reservation => ({ id, mode: "table", venue: "Theory", mapsUrl: null, game: null, guests: 4, date, time: "7:00 PM", eventId: null });
const party = (venue: string, date: string | null): Reservation => ({ id: "party", mode: "party", venue, mapsUrl: null, game: "Miami vs Texas Tech", guests: 12, date, time: "Arrive 6:30 PM ET", eventId: "preview-cowboys-watch-party" });

describe("reservations a fan booked", () => {
  it("shows a booking on the calendar day it was booked for", () => {
    const list = saveReservation(saveReservation([], table("a", "2026-12-18")), table("b", "2026-12-16"));
    expect(reservationDates(list)).toEqual(["2026-12-16", "2026-12-18"]);
    expect(reservationsOn(list, "2026-12-18").map(r => r.id)).toEqual(["a"]);
    expect(reservationsOn(list, "2026-12-17")).toEqual([]);
  });
  it("lists the soonest booking first, with undated ones last", () => {
    const list = saveReservation(saveReservation(saveReservation([], party("Theory", null)), table("a", "2026-12-18")), table("b", "2026-12-16"));
    expect(list.map(r => r.id)).toEqual(["b", "a", "party"]);
    expect(nextReservation(list)?.id).toBe("b");
  });
  it("keeps one hosted watch party while tables add up", () => {
    const list = saveReservation(saveReservation(saveReservation([], party("Theory", "2026-12-19")), table("a", "2026-12-18")), party("Brickhouse", "2026-12-20"));
    expect(list.filter(r => r.mode === "party").map(r => r.venue)).toEqual(["Brickhouse"]);
    expect(list).toHaveLength(2);
  });
  it("removing a booking takes it off every list", () => {
    const list = removeReservation(saveReservation([], table("a", "2026-12-18")), "a");
    expect(list).toEqual([]);
    expect(reservationDates(list)).toEqual([]);
  });
  it("puts a watch party on the game's Eastern-time day", () => {
    expect(gameDay("2026-12-20T01:00Z")).toBe("2026-12-19");
    expect(gameDay(undefined)).toBeNull();
    expect(gameDay("nope")).toBeNull();
  });
  it("describes when the booking is", () => {
    expect(reservationWhen(table("a", "2026-12-18"))).toBe("Fri, Dec 18 · 7:00 PM");
    expect(reservationWhen(party("Theory", null))).toContain("date set when you pick the game");
  });
});
