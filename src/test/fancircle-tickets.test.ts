import { describe, expect, it } from "vitest";
import { clampQty, gameTimeET, groupTicketRequest, matchupTitle, purchaseOutcome, readTicketSearch, sampleSeats, seatGeekUrl, stadiumSections, ticketTotals, upcomingTicketGames, searchTicketGames, ticketSearchDays, mergeGames, ticketSportMatches, ticketSportConnected, TICKET_INVENTORY_VERIFIED, TICKET_LEVELS } from "@/lib/fancircle/tickets";
import type { ScoreGame } from "@/lib/fancircle/scores";

const game = (id: string, state: string, date: string, home = "Miami Hurricanes", away = "Texas Tech Red Raiders"): ScoreGame =>
  ({ id, eventId: id, league: "CFB", state, detail: "", date, home: { abbr: "MIA", name: home, short: "Miami", score: "", rank: 7 }, away: { abbr: "TTU", name: away, short: "Texas Tech", score: "", rank: 10 } });

describe("Game tickets", () => {
  it("groups NCAA college games without including professional or unconnected UFC events", () => {
    expect(ticketSportMatches("CFB", "NCAA")).toBe(true);
    expect(ticketSportMatches("CBB", "NCAA")).toBe(true);
    expect(ticketSportMatches("NBA", "NCAA")).toBe(false);
    expect(ticketSportMatches("NFL", "NFL")).toBe(true);
    expect(ticketSportMatches("NBA", "NFL")).toBe(false);
    expect(ticketSportMatches("NBA", "UFC")).toBe(false);
    expect(ticketSportMatches("NBA", "All")).toBe(true);
    for (const sport of ["NFL", "NBA", "NCAA", "MLS", "MLB", "NHL", "WNBA", "All"]) expect(ticketSportConnected(sport)).toBe(true);
    for (const sport of ["UFC", "F1", "Tennis"]) expect(ticketSportConnected(sport)).toBe(false);
  });
  it("prices the reference order: two Lower Level tickets are $840 plus $68 fees, $908 in all", () => {
    expect(TICKET_LEVELS.map(l => l.price)).toEqual([420, 290, 140]);
    expect(ticketTotals(420, 2)).toEqual({ qty: 2, subtotal: 840, fees: 68, total: 908 });
  });
  it("keeps the ticket count between 1 and 8", () => {
    expect(clampQty(0)).toBe(1); expect(clampQty(40)).toBe(8); expect(clampQty("3")).toBe(3); expect(clampQty("x")).toBe(2);
  });
  it("never confirms or charges a purchase without authorized inventory and the provider's confirmation", () => {
    expect(TICKET_INVENTORY_VERIFIED).toBe(false);
    expect(purchaseOutcome(false, true)).toBe("simulated");
    expect(purchaseOutcome(true, false)).toBe("simulated");
    expect(purchaseOutcome(true, true)).toBe("confirmed");
  });
  it("sends real purchases to SeatGeek, tracked only when a partner ID exists", () => {
    expect(seatGeekUrl("Miami Hurricanes", "Texas Tech Red Raiders", "")).toBe("https://seatgeek.com/search?search=Miami%20Hurricanes%20Texas%20Tech%20Red%20Raiders");
    expect(seatGeekUrl("A", "B", "123")).toBe("https://seatgeek.com/search?search=A%20B&aid=123");
  });
  it("shows the Miami game as #7 Miami vs #10 Texas Tech at 7:30 PM Eastern on Dec 19", () => {
    const g = game("1", "pre", "2026-12-20T00:30Z");
    expect(matchupTitle(g)).toBe("#7 Miami vs #10 Texas Tech");
    expect(gameTimeET(g.date)).toBe("Sat, Dec 19 • 7:30 PM ET");
  });
  it("lists only games that have not started, soonest first", () => {
    const list = upcomingTicketGames([game("late", "pre", "2026-12-22T00:00Z"), game("done", "post", "2026-12-10T00:00Z"), game("soon", "pre", "2026-12-20T00:00Z"), game("tbd", "pre", "2026-12-19T00:00Z", "TBD")].map(g => g.id === "tbd" ? { ...g, home: { ...g.home, abbr: "TBD" } } : g));
    expect(list.map(g => g.id)).toEqual(["soon", "late"]);
    expect(upcomingTicketGames([game("a", "pre", "2026-12-20T00:00Z")], "NBA")).toEqual([]);
  });
  it("finds upcoming games by team, venue, city, sport or date and never a finished one", () => {
    const miami = { ...game("m", "pre", "2026-12-20T00:30Z"), venue: "Hard Rock Stadium", city: "Miami Gardens, FL" };
    const bulls: ScoreGame = { id: "b", eventId: "b", league: "NBA", state: "pre", detail: "", date: "2026-12-18T01:00Z", home: { abbr: "CHI", name: "Chicago Bulls", score: "" }, away: { abbr: "NY", name: "New York Knicks", score: "" } };
    const done = { ...game("d", "post", "2026-12-10T00:00Z"), venue: "Hard Rock Stadium" };
    const all = [miami, bulls, done];
    expect(searchTicketGames(all, "texas tech").map(g => g.id)).toEqual(["m"]);
    expect(searchTicketGames(all, "Hard Rock").map(g => g.id)).toEqual(["m"]);
    expect(searchTicketGames(all, "basketball").map(g => g.id)).toEqual(["b"]);
    expect(searchTicketGames(all, "dec 19").map(g => g.id)).toEqual(["m"]);
    expect(searchTicketGames(all, "bulls miami")).toEqual([]);
    expect(searchTicketGames(all, "  ")).toEqual([]);
    expect(mergeGames([miami], [miami, bulls]).map(g => g.id)).toEqual(["m", "b"]);
  });
  it("searches seven days ahead, counted in Eastern time", () => {
    expect(ticketSearchDays(Date.parse("2026-12-17T03:00Z"))).toEqual(["20261216", "20261217", "20261218", "20261219", "20261220", "20261221", "20261222"]);
  });
  it("gives the same game the same sample sections and seats every time", () => {
    const a = stadiumSections("CFB/1"), b = stadiumSections("CFB/1");
    expect(a).toHaveLength(72); expect(a.map(s => s.available)).toEqual(b.map(s => s.available));
    expect(a.some(s => s.available) && a.some(s => !s.available)).toBe(true);
    expect(sampleSeats("104", 2)).toEqual(sampleSeats("104", 2));
    expect(sampleSeats("104", 2).seats).toMatch(/^Seats \d+–\d+$/);
  });
  it("prepares a FEVO group request without pretending it is connected", () => {
    expect(groupTicketRequest("CFB", "1", "circle", 20)).toEqual({ provider: "fevo", league: "CFB", eventId: "1", circleId: "circle", size: 8, status: "not_connected" });
  });
  it("reads the seat choice from the address safely", () => {
    expect(readTicketSearch({ section: 104, qty: "99", level: 4 })).toEqual({ section: "104", qty: 8 });
  });
});
