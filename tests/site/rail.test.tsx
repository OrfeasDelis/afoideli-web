// @vitest-environment jsdom
// The Rail (round 12): one row of cards that scrolls sideways. It is a labelled region the keyboard can reach; its two
// buttons exist only when the row overflows, each scrolls by about the row's visible width and is disabled at its end.
// jsdom has no layout, so the measure is injected: the Rail reads the row through `measure`, which a test replaces.
import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Rail } from "@/components/site/Rail";
import { renderClient } from "../behaviour/render-client.tsx";

/** A matchMedia that answers the reduced-motion query as given and never changes. */
function stubMotion(reduced: boolean): void {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("prefers-reduced-motion") ? reduced : false,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

beforeEach(() => stubMotion(false));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const items = ["Α", "Β", "Γ"].map((name) => (
  <a key={name} href={`/${name}`}>
    {name}
  </a>
));

/** A measure of a row 300 wide holding 1000, scrolled as given. */
const overflowing = (scrollLeft: number) => () => ({ scrollLeft, clientWidth: 300, scrollWidth: 1000 });
const NAME = "Συλλογές";

describe("the rail", () => {
  it("is a labelled region the keyboard can reach, with one list item per card", () => {
    renderClient(<Rail label={NAME} size="card">{items}</Rail>);
    const region = screen.getByRole("region", { name: NAME });
    expect(region).toHaveAttribute("tabindex", "0");
    expect(region.querySelectorAll("ul > li")).toHaveLength(3);
    expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(["/Α", "/Β", "/Γ"]);
  });

  it("carries its size as a class and has no buttons when nothing overflows", () => {
    const { container } = renderClient(<Rail label="Χώροι" size="tile">{items}</Rail>);
    expect(container.querySelector(".site-rail")).toHaveClass("site-rail--tile");
    expect(screen.queryByRole("button")).toBeNull();
    cleanup();
    renderClient(<Rail label="Χώροι" size="tile" measure={() => ({ scrollLeft: 0, clientWidth: 900, scrollWidth: 900 })}>{items}</Rail>);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows two buttons that name the row when it overflows, the first disabled at the start", () => {
    renderClient(<Rail label={NAME} size="card" measure={overflowing(0)}>{items}</Rail>);
    expect(screen.getByRole("button", { name: `Προηγούμενα: ${NAME}` })).toBeDisabled();
    expect(screen.getByRole("button", { name: `Επόμενα: ${NAME}` })).toBeEnabled();
  });

  it("disables the second button at the end and enables both in the middle", () => {
    renderClient(<Rail label={NAME} size="card" measure={overflowing(700)}>{items}</Rail>);
    expect(screen.getByRole("button", { name: `Επόμενα: ${NAME}` })).toBeDisabled();
    expect(screen.getByRole("button", { name: `Προηγούμενα: ${NAME}` })).toBeEnabled();
    cleanup();
    renderClient(<Rail label={NAME} size="card" measure={overflowing(300)}>{items}</Rail>);
    expect(screen.getByRole("button", { name: `Επόμενα: ${NAME}` })).toBeEnabled();
    expect(screen.getByRole("button", { name: `Προηγούμενα: ${NAME}` })).toBeEnabled();
  });

  it("scrolls by about its visible width, smoothly", () => {
    renderClient(<Rail label={NAME} size="card" measure={overflowing(300)}>{items}</Rail>);
    const scrollBy = vi.fn();
    screen.getByRole("region", { name: NAME }).scrollBy = scrollBy;
    fireEvent.click(screen.getByRole("button", { name: `Επόμενα: ${NAME}` }));
    fireEvent.click(screen.getByRole("button", { name: `Προηγούμενα: ${NAME}` }));
    expect(scrollBy.mock.calls.map(([options]) => options)).toEqual([
      { left: 300, behavior: "smooth" },
      { left: -300, behavior: "smooth" },
    ]);
  });

  it("scrolls at once when the visitor asks for reduced motion", () => {
    stubMotion(true);
    renderClient(<Rail label={NAME} size="card" measure={overflowing(0)}>{items}</Rail>);
    const scrollBy = vi.fn();
    screen.getByRole("region", { name: NAME }).scrollBy = scrollBy;
    fireEvent.click(screen.getByRole("button", { name: `Επόμενα: ${NAME}` }));
    expect(scrollBy).toHaveBeenCalledWith({ left: 300, behavior: "auto" });
  });

  it("follows the row as it scrolls", () => {
    let left = 0;
    renderClient(<Rail label={NAME} size="card" measure={() => ({ scrollLeft: left, clientWidth: 300, scrollWidth: 1000 })}>{items}</Rail>);
    expect(screen.getByRole("button", { name: `Προηγούμενα: ${NAME}` })).toBeDisabled();
    left = 400;
    act(() => {
      fireEvent.scroll(screen.getByRole("region", { name: NAME }));
    });
    expect(screen.getByRole("button", { name: `Προηγούμενα: ${NAME}` })).toBeEnabled();
  });
});
