// @vitest-environment jsdom
// components/templates/collection/shared/PhotoRow.tsx, the row of photographs the tile and fittings layouts share: its
// two step buttons follow the row's edges, which it reads when the row is resized and when it scrolls. jsdom lays
// nothing out and has no ResizeObserver, so a stand-in observer measures the row as a browser would and reports once
// when it starts observing, as the browser's does; each test sets the measures. Every value is a test value.
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PhotoRow } from "@/components/templates/collection/shared/PhotoRow";
import { renderClient } from "../behaviour/render-client.tsx";
import { photo } from "./collection-fixtures";

interface Measures {
  scrollLeft: number;
  clientWidth: number;
  scrollWidth: number;
}

/** What the row measures in the current test, and the row's scrollBy. */
let measures: Measures = { scrollLeft: 0, clientWidth: 1000, scrollWidth: 1800 };
const scrollBy = vi.fn();

/** Gives the observed row the test's measures and a scrollBy, then reports once, as a browser's observer does on start. */
class MeasuringObserver {
  constructor(private readonly report: ResizeObserverCallback) {}
  observe(element: Element): void {
    Object.defineProperties(element, {
      scrollLeft: { configurable: true, get: () => measures.scrollLeft },
      clientWidth: { configurable: true, get: () => measures.clientWidth },
      scrollWidth: { configurable: true, get: () => measures.scrollWidth },
      scrollBy: { configurable: true, value: scrollBy },
    });
    this.report([], this as unknown as ResizeObserver);
  }
  unobserve(): void {}
  disconnect(): void {}
}

beforeEach(() => {
  measures = { scrollLeft: 0, clientWidth: 1000, scrollWidth: 1800 };
  scrollBy.mockClear();
  vi.stubGlobal("ResizeObserver", MeasuringObserver);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const IMAGES = [photo("a"), photo("b"), photo("c")];
const previous = (): HTMLElement => screen.getByRole("button", { name: "Προηγούμενες φωτογραφίες" });
const next = (): HTMLElement => screen.getByRole("button", { name: "Επόμενες φωτογραφίες" });

describe("the row's step buttons", () => {
  it("mark «Προηγούμενες» unavailable at the row's start, and step on by most of the row's width with «Επόμενες»", () => {
    renderClient(<PhotoRow images={IMAGES} />);

    expect(previous()).toHaveAttribute("aria-disabled", "true");
    expect(next()).not.toHaveAttribute("aria-disabled");
    fireEvent.click(previous());
    expect(scrollBy).not.toHaveBeenCalled();
    fireEvent.click(next());
    expect(scrollBy).toHaveBeenCalledWith({ left: 850, behavior: "smooth" });
  });

  it("mark «Επόμενες» unavailable and inert at the row's end, and step back with «Προηγούμενες»", () => {
    renderClient(<PhotoRow images={IMAGES} />);
    measures = { ...measures, scrollLeft: 800 };
    fireEvent.scroll(screen.getByRole("region", { name: "Σειρά φωτογραφιών" }));

    expect(next()).toHaveAttribute("aria-disabled", "true");
    expect(previous()).not.toHaveAttribute("aria-disabled");
    fireEvent.click(next());
    expect(scrollBy).not.toHaveBeenCalled();
    fireEvent.click(previous());
    expect(scrollBy).toHaveBeenCalledWith({ left: -850, behavior: "smooth" });
  });

  it("jump rather than glide under reduced motion", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(prefers-reduced-motion: reduce)", addEventListener: () => undefined, removeEventListener: () => undefined }));
    renderClient(<PhotoRow images={IMAGES} />);

    fireEvent.click(next());
    expect(scrollBy).toHaveBeenCalledWith({ left: 850, behavior: "auto" });
  });

  it("are left out while nothing overflows", () => {
    measures = { scrollLeft: 0, clientWidth: 1000, scrollWidth: 1000 };
    renderClient(<PhotoRow images={IMAGES} />);

    expect(screen.queryByRole("button", { name: "Επόμενες φωτογραφίες" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Προηγούμενες φωτογραφίες" })).toBeNull();
  });
});
