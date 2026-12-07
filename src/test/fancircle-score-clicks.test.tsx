import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { LiveScores } from "@/components/fancircle/LiveScores";
import { loadScores, type ScoreGame } from "@/lib/fancircle/scores";

const navigate = vi.hoisted(() => vi.fn());
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => navigate,
  Link: ({ children, to, params, ...props }: { children: ReactNode; to: string; params: { league: string; id: string } }) => <a href={to.replace("$league", params.league).replace("$id", params.id)} {...props}>{children}</a>,
}));
vi.mock("@/lib/fancircle/scores", async original => ({ ...(await original<typeof import("@/lib/fancircle/scores")>()), loadScores: vi.fn() }));

const game: ScoreGame = {
  id: "CFB-401810001", eventId: "401810001", league: "CFB", state: "in", detail: "3rd · 8:24",
  away: { abbr: "ALA", name: "Alabama Crimson Tide", score: "21" },
  home: { abbr: "UGA", name: "Georgia Bulldogs", score: "24" },
};

beforeEach(() => {
  vi.mocked(loadScores).mockResolvedValue([game]);
  vi.stubGlobal("PointerEvent", class extends MouseEvent {
    pointerId: number;
    pointerType: string;
    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init);
      this.pointerId = init.pointerId ?? 0;
      this.pointerType = init.pointerType ?? "";
    }
  });
  vi.stubGlobal("requestAnimationFrame", vi.fn(() => 1));
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
});

afterEach(() => {
  cleanup();
  navigate.mockReset();
  vi.unstubAllGlobals();
});

it("opens a score's Game Center after a tap with slight finger movement", async () => {
  const { container } = render(<LiveScores />);
  const chip = await screen.findByRole("link", { name: /CFB/ });
  const window = container.querySelector(".fc-ticker-window");
  if (!window) throw new Error("Score ticker missing");
  fireEvent.pointerDown(chip, { pointerType: "touch", pointerId: 1, clientX: 100, clientY: 30 });
  fireEvent.pointerMove(window, { pointerType: "touch", pointerId: 1, clientX: 103, clientY: 32 });
  fireEvent.pointerUp(chip, { pointerType: "touch", pointerId: 1, clientX: 103, clientY: 32 });
  await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: "/games/$league/$id", params: { league: "CFB", id: "401810001" } }));
});

it("treats deliberate movement as a drag instead of opening a score", async () => {
  const { container } = render(<LiveScores />);
  const chip = await screen.findByRole("link", { name: /CFB/ });
  const window = container.querySelector(".fc-ticker-window");
  if (!(window instanceof HTMLElement)) throw new Error("Score ticker missing");
  window.setPointerCapture = vi.fn();
  fireEvent.pointerDown(chip, { pointerType: "mouse", pointerId: 1, clientX: 100, clientY: 30 });
  fireEvent.pointerMove(window, { pointerType: "mouse", pointerId: 1, clientX: 140, clientY: 30 });
  fireEvent.pointerUp(window, { pointerType: "mouse", pointerId: 1, clientX: 140, clientY: 30 });
  expect(navigate).not.toHaveBeenCalled();
});
