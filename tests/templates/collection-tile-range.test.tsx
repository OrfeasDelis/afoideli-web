// @vitest-environment jsdom
// The tile layout's range band (components/templates/collection/tile: TileRange.tsx, TileTabs.tsx): what the record
// offers to choose from, on the light ground, in tabs that follow the WAI-ARIA tabs pattern; the colours as slabs that
// choose the colour whose sizes and codes show, loaded lazily at the slab's own width; the surfaces and the sizes.
// Every value is a test value, not a fact of any product.
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CollectionPage } from "@/components/templates/collection";
import { SLAB_SIZES } from "@/components/templates/collection/tile/model";
import type { CollectionView } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";
import { MINIMAL, TILE } from "./collection-fixtures";

/** The section nav watches the sections with an IntersectionObserver, which jsdom lacks. */
class QuietObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", QuietObserver);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** The band reads the record's options, surfaces, sizes and material images: TILE has them all. */
const PAGE: CollectionView = TILE;

const render = (view: CollectionView) => renderClient(<CollectionPage collection={view} />);
const rangePanel = (container: HTMLElement): HTMLElement => within(container.querySelector("#range") as HTMLElement).getByRole("tabpanel");

describe("the range band", () => {
  it("is a light band whose tabs name what the record has, one panel shown at a time", () => {
    const { container } = render(PAGE);
    const range = container.querySelector("#range") as HTMLElement;
    const tabs = within(range).getAllByRole("tab");

    expect(range).toHaveClass("fb-tile-range");
    expect(within(range).getByRole("tablist")).toHaveAccessibleName("Χρώματα και επιφάνειες");
    expect(tabs.map((tab) => tab.textContent)).toEqual(["Χρώματα", "Μεγέθη και πάχη"]);
    expect(tabs.map((tab) => tab.getAttribute("aria-selected"))).toEqual(["true", "false"]);
    expect(within(range).getAllByRole("tabpanel")).toHaveLength(1);
    expect(rangePanel(container)).toHaveAccessibleName("Χρώματα");
  });

  it("moves between tabs with the arrow keys, Home and End, the tab stop following the choice", () => {
    const { container } = render(PAGE);
    const range = container.querySelector("#range") as HTMLElement;
    const [colours, sizes] = within(range).getAllByRole("tab") as [HTMLElement, HTMLElement];

    colours.focus();
    fireEvent.keyDown(colours, { key: "ArrowRight" });
    expect(sizes).toHaveAttribute("aria-selected", "true");
    expect(sizes).toHaveFocus();
    expect([colours.tabIndex, sizes.tabIndex]).toEqual([-1, 0]);
    expect(rangePanel(container).querySelector("table")).toHaveTextContent("Surface Two");
    fireEvent.keyDown(sizes, { key: "ArrowRight" });
    expect(colours).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(colours, { key: "End" });
    expect(sizes).toHaveFocus();
    fireEvent.keyDown(sizes, { key: "Home" });
    expect(colours).toHaveFocus();
  });

  it("leaves the arrows, Home and End with Alt, Ctrl or Meta to the browser", () => {
    const { container } = render(PAGE);
    const [colours] = within(container.querySelector("#range") as HTMLElement).getAllByRole("tab") as [HTMLElement];

    colours.focus();
    // fireEvent returns false when the handler called preventDefault.
    expect(fireEvent.keyDown(colours, { key: "ArrowRight", altKey: true })).toBe(true);
    expect(fireEvent.keyDown(colours, { key: "End", ctrlKey: true })).toBe(true);
    expect(fireEvent.keyDown(colours, { key: "ArrowLeft", metaKey: true })).toBe(true);
    expect(colours).toHaveAttribute("aria-selected", "true");
    expect(colours).toHaveFocus();
  });

  it("chooses a colour by its slab and shows that colour's sizes and codes on the chosen surface", () => {
    const { container } = render(PAGE);
    const panel = rangePanel(container);
    const slabs = within(panel).getByRole("radiogroup", { name: /Χρώμα/ });

    expect(within(slabs).getByRole("radio", { name: /Option c1/ })).toHaveAttribute("aria-checked", "true");
    expect(panel.querySelector(".ad-formatlist")).toHaveTextContent("T-001");
    fireEvent.click(within(slabs).getByRole("radio", { name: /Option c2/ }));
    expect(panel.querySelector(".ad-formatlist")).toHaveTextContent("T-002");
    expect(slabs).toHaveTextContent("Κατόπιν ερωτήματος");
  });

  // A record that states no size row (Faces & Figures) has no «Διαθέσιμα μεγέθη» line to show, so the band does not
  // draw an empty one; it keeps its samples request and its save toggle.
  it("draws no «Διαθέσιμα μεγέθη» line when the chosen surface has no size row", () => {
    // One kind of range data left, the colours: the band shows its one panel without tabs.
    const panel = render({ ...PAGE, formats: {} }).container.querySelector("#range") as HTMLElement;
    expect(within(panel).queryByRole("tablist")).toBeNull();
    expect(panel.querySelector(".ad-formatlist")).toBeNull();
    expect(panel).not.toHaveTextContent("Διαθέσιμα μεγέθη");
    expect(within(panel).getByRole("link", { name: /Ζητήστε δείγματα/ })).toBeInTheDocument();
    expect(within(panel).getByRole("radiogroup", { name: /Επιφάνεια/ })).toBeInTheDocument();
  });

  it("loads the slabs lazily, at the slab's own width, chosen or only shown", () => {
    const chosen = rangePanel(render(PAGE).container).querySelectorAll(".ad-swatch img");
    expect(chosen.length).toBeGreaterThan(0);
    for (const image of chosen) {
      expect(image).toHaveAttribute("loading", "lazy");
      expect(image).toHaveAttribute("sizes", SLAB_SIZES);
    }
    cleanup();
    const shown = rangePanel(render({ ...PAGE, material: {}, formats: {} }).container).querySelectorAll(".fb-tile-slab img");
    expect(shown.length).toBeGreaterThan(0);
    for (const image of shown) {
      expect(image).toHaveAttribute("loading", "lazy");
      expect(image).toHaveAttribute("sizes", SLAB_SIZES);
    }
  });

  it("shows each slab in the chosen surface's material image, else the colour's own, a colour the surface's codes leave out marked unavailable", () => {
    const { container } = render(PAGE);
    const panel = rangePanel(container);
    const images = (): (string | null)[] => [...panel.querySelectorAll(".ad-swatch")].map((swatch) => swatch.querySelector("img")?.getAttribute("src") ?? null);

    expect(images().map((src) => src?.includes("m-c1-s1") || src?.includes("m-c2-s1"))).toEqual([true, true]);
    fireEvent.click(within(panel).getByRole("radio", { name: "Surface Two" }));
    expect(images()[0]).toContain("m-c1-s2");
    expect(images()[1]).toContain("c2.webp");
    const second = panel.querySelectorAll(".ad-swatch")[1];
    expect(second).toHaveClass("ad-swatch--unavailable");
    expect(second).toHaveTextContent("Όχι σε Surface Two");
    expect(panel.querySelector(".ad-formatlist")).toHaveTextContent("T-003");
  });

  it("moves the choice to a colour the newly chosen surface offers, so the chosen slab is never one marked unavailable", () => {
    const { container } = render(PAGE);
    const panel = rangePanel(container);
    fireEvent.click(within(panel).getByRole("radio", { name: /^Option c2/u }));
    expect(panel.querySelector(".ad-swatch[aria-checked='true']")).toHaveTextContent("Option c2");
    fireEvent.click(within(panel).getByRole("radio", { name: "Surface Two" }));
    expect(panel.querySelector(".ad-swatch[aria-checked='true']")).toHaveTextContent("Option c1");
  });

  it("shows the colours as plain slabs and the surfaces in their own tab when no material image ties them", () => {
    const { container } = render({ ...PAGE, material: {}, formats: {} });
    const range = container.querySelector("#range") as HTMLElement;

    expect(within(range).getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["Χρώματα", "Επιφάνειες"]);
    expect(within(rangePanel(container)).queryAllByRole("radio")).toEqual([]);
    expect(rangePanel(container).querySelectorAll(".fb-tile-slab img")).toHaveLength(2);
    fireEvent.click(within(range).getByRole("tab", { name: "Επιφάνειες" }));
    expect(rangePanel(container)).toHaveTextContent("Ανάγλυφη επιφάνεια");
  });

  it("shows the original design package's placeholder for a colour without an image, and the colours by name when none has one", () => {
    const one: CollectionView = { ...PAGE, material: {}, formats: {}, colours: TILE.colours.map((colour, index) => (index === 1 ? { ...colour, swatch: null } : colour)) };
    const { container } = render(one);
    expect(rangePanel(container).querySelectorAll(".ad-media--empty")).toHaveLength(1);
    cleanup();
    const none = { ...one, colours: one.colours.map((colour) => ({ ...colour, swatch: null })) };
    const names = render(none).container;
    expect(rangePanel(names).querySelector(".ad-media--empty")).toBeNull();
    expect(rangePanel(names)).toHaveTextContent("Option c1");
  });

  it("is left out with no tabs for a record with no range data", () => {
    const { container } = render({ ...MINIMAL, category: "tiles" });
    expect(container.querySelector("#range")).toBeNull();
    expect(container.querySelector('[role="tablist"]')).toBeNull();
  });
});
