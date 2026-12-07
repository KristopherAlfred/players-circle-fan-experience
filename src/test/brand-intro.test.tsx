import { act, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BrandIntro } from "@/components/fancircle/BrandIntro";

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
function motionPreference(reduced: boolean) {
  vi.stubGlobal("matchMedia", () => ({ matches: reduced, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
}
describe("official logo intro controls", () => {
  it.each(["fan", "players"] as const)("gives the slower %s intro four seconds once artwork is ready", (brand) => {
    vi.useFakeTimers(); motionPreference(false);
    const complete = vi.fn();
    const { container } = render(<BrandIntro brand={brand} onComplete={complete} />);
    const image = container.querySelector(".brand-intro-final");
    if (!image) throw new Error("Intro artwork unavailable");
    fireEvent.load(image);
    act(() => vi.advanceTimersByTime(3999)); expect(complete).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1)); expect(complete).toHaveBeenCalledTimes(1);
  });
  it("lets fans skip immediately", () => {
    motionPreference(false); const complete = vi.fn();
    const { getByRole } = render(<BrandIntro brand="players" onComplete={complete} />);
    fireEvent.click(getByRole("button", { name: "Skip intro" }));
    expect(complete).toHaveBeenCalledTimes(1);
  });
  it("uses a short static hold for reduced motion", () => {
    vi.useFakeTimers(); motionPreference(true); const complete = vi.fn();
    const { container } = render(<BrandIntro onComplete={complete} />);
    const image = container.querySelector(".brand-intro-final");
    if (!image) throw new Error("Intro artwork unavailable");
    fireEvent.load(image);
    act(() => vi.advanceTimersByTime(650)); expect(complete).toHaveBeenCalledTimes(1);
  });
});