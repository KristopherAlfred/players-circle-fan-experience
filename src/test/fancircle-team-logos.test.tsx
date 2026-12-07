import type { ReactNode } from "react";
import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { TeamLogoMarquee } from "@/components/fancircle/TeamLogoMarquee";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, ...props }: { children: ReactNode; to: string }) => <a href={to} {...props}>{children}</a>,
}));

class ResizeObserverMock {
  observe() {}
  disconnect() {}
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function measureRail(viewportWidth: number, contentWidth: number) {
  vi.stubGlobal("ResizeObserver", ResizeObserverMock);
  vi.spyOn(Element.prototype, "clientWidth", "get").mockImplementation(function (this: Element) {
    return this.classList.contains("fc-team-logo-rail") ? viewportWidth : 0;
  });
  vi.spyOn(Element.prototype, "scrollWidth", "get").mockImplementation(function (this: Element) {
    return this.classList.contains("fc-team-logo-group") ? contentWidth : 0;
  });
}

it("shows only team logos and stays still when the row fits", async () => {
  measureRail(320, 124);
  const { container, queryByText, getByRole } = render(<TeamLogoMarquee names={["Dallas Cowboys", "Chicago Bulls"]} />);
  await waitFor(() => expect(container.querySelector(".fc-team-logo-track")).not.toHaveClass("is-moving"));
  expect(container.querySelectorAll(".fc-team-logo-group")).toHaveLength(1);
  expect(container.querySelectorAll(".fc-team-logo-link img")).toHaveLength(2);
  expect(queryByText("Dallas Cowboys")).not.toBeInTheDocument();
  expect(getByRole("link", { name: "Open Dallas Cowboys" })).toHaveAttribute("href", "/teams/$id");
});

it("duplicates the logos into a left-moving loop only when they overflow", async () => {
  measureRail(100, 220);
  const { container } = render(<TeamLogoMarquee names={["Dallas Cowboys", "Chicago Bulls"]} />);
  await waitFor(() => expect(container.querySelector(".fc-team-logo-track")).toHaveClass("is-moving"));
  expect(container.querySelectorAll(".fc-team-logo-group")).toHaveLength(2);
  expect(container.querySelector(".fc-team-logo-group[aria-hidden='true']")).toBeInTheDocument();
});
