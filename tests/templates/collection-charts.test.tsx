// @vitest-environment jsdom
// components/templates/collection/fittings/ChartRow.tsx: the colour charts a record holds (Zebis Smile prints its
// palette as charts) stand on the fittings page as a captioned row of pictures, by the owner's decision, in the
// photograph row's form, after the page index and before the products. Each chart is contained whole in a 4:5 frame,
// its printed heading under it; the row is a labelled region the keyboard can scroll, with two step buttons named for
// the charts; the page index names the row. A record without charts shows no row and no index entry. jsdom lays
// nothing out: a stand-in observer measures the row as a browser would. Every value is a test value.
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CollectionPage } from "@/components/templates/collection";
import { ChartRow } from "@/components/templates/collection/fittings/ChartRow";
import { fittingsSections } from "@/components/templates/collection/fittings/model";
import type { ChartView, CollectionView, OptionView } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";
import { card, collection, photo } from "./collection-fixtures";

const scrollBy = vi.fn();

/** Measures the observed row as a phone would draw four charts, wider than its window, and reports once on start. */
class MeasuringObserver {
  constructor(private readonly report: ResizeObserverCallback) {}
  observe(element: Element): void {
    Object.defineProperties(element, {
      scrollLeft: { configurable: true, get: () => 0 },
      clientWidth: { configurable: true, get: () => 390 },
      scrollWidth: { configurable: true, get: () => 1300 },
      scrollBy: { configurable: true, value: scrollBy },
    });
    this.report([], this as unknown as ResizeObserver);
  }
  unobserve(): void {}
  disconnect(): void {}
}

class QuietObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

beforeEach(() => {
  scrollBy.mockClear();
  vi.stubGlobal("ResizeObserver", MeasuringObserver);
  vi.stubGlobal("IntersectionObserver", QuietObserver);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const chart = (id: string, caption: string, codes: readonly string[]): ChartView => ({
  id,
  image: photo(`chart-${id}`, { width: 480, height: 1045, alt: `Χρωματολόγιο ${id}`, caption }),
  codes,
});

const CHARTS: readonly ChartView[] = [
  chart("laka", "Χρώματα λάκας επίπλων", ["L1013", "L9005"]),
  chart("melamini", "Μελαμίνες επίπλων", ["M3800"]),
  chart("kontra", "Χρώματα από κον/κε", ["D1001"]),
  chart("epifaneies", "Κεραμικά χρώματα · Λευκές επιφάνειες", ["E2000", "S1000"]),
];

const code = (name: string, chartId: string): OptionView => ({ id: name.toLowerCase(), name, swatch: null, status: "documented", chart: chartId });

/** A furniture series of room photographs, its palette printed as codes. */
const BASE: Partial<CollectionView> = {
  name: "Σειρά συνθέσεων δοκιμής",
  category: "furniture",
  colours: [code("L1013", "laka"), code("L9005", "laka"), code("M3800", "melamini"), code("D1001", "kontra"), code("E2000", "epifaneies"), code("S1000", "epifaneies")],
  media: { hero: photo("hero", { width: 1600, height: 1273 }), card: photo("card", { width: 1600, height: 1297 }) },
  products: { items: ["m1", "m2", "m3"].map((id) => card(id, { name: `MODEL ${id}` })), total: 3 },
};
/** The same series whose palette the maker prints as four charts, as Smile is. */
const SERIES: CollectionView = collection({ ...BASE, charts: CHARTS });
/** The same series without charts. */
const PLAIN: CollectionView = collection(BASE);

describe("the row of colour charts", () => {
  it("stands each chart whole in the original design package's 4:5 frame, contained, with its printed heading under it", () => {
    const { container } = renderClient(<ChartRow charts={CHARTS} />);
    const section = container.querySelector("section#charts") as HTMLElement;
    expect(within(section).getByRole("heading", { level: 2, name: "Χρωματολόγια" })).toBeInTheDocument();
    expect(section.querySelector(".kicker")).toHaveTextContent("4 χρωματολόγια");
    const figures = [...section.querySelectorAll("figure")];
    expect(figures).toHaveLength(4);
    for (const [index, figure] of figures.entries()) {
      expect(figure.querySelector(".ad-media")).toHaveClass("ad-media--4x5", "ad-media--contain");
      expect(figure.querySelector("img")).toHaveAttribute("alt", CHARTS[index]?.image.alt);
      expect(figure.querySelector("figcaption")).toHaveTextContent(CHARTS[index]?.image.caption ?? "");
    }
  });

  it("is a labelled region the keyboard can scroll, with two buttons named for the charts that step along it", () => {
    renderClient(<ChartRow charts={CHARTS} />);
    expect(screen.getByRole("region", { name: "Σειρά χρωματολογίων" })).toHaveAttribute("tabindex", "0");
    const previous = screen.getByRole("button", { name: "Προηγούμενα χρωματολόγια" });
    const next = screen.getByRole("button", { name: "Επόμενα χρωματολόγια" });
    expect(previous).toHaveAttribute("aria-disabled", "true");
    expect(next).not.toHaveAttribute("aria-disabled");
    fireEvent.click(next);
    expect(scrollBy).toHaveBeenCalledWith({ left: 390 * 0.85, behavior: "smooth" });
  });

  // A chart opens at full size when clicked, since its printed codes are too small to read in the row: each chart's
  // picture is a plain link to the chart's own file, which the browser opens at the file's size; its name says so, its
  // caption stays outside it, and the row holds no other link.
  it("opens each chart at full size: its picture is a link to the chart's own file, named for it", () => {
    const { container } = renderClient(<ChartRow charts={CHARTS} />);
    const figures = [...container.querySelectorAll("section#charts figure")];
    for (const [index, figure] of figures.entries()) {
      const chartView = CHARTS[index];
      const link = figure.querySelector("a");
      expect(link).toHaveAttribute("href", chartView?.image.src);
      expect(link).toHaveAccessibleName(`Δείτε το χρωματολόγιο σε πλήρες μέγεθος: ${chartView?.image.caption}`);
      expect(link?.querySelector(".ad-media--contain img")).toHaveAttribute("src");
      expect(link).not.toHaveAttribute("target");
      expect(figure.querySelector("figcaption")?.closest("a")).toBeNull();
    }
    expect(within(container.querySelector("section#charts") as HTMLElement).getAllByRole("link")).toHaveLength(CHARTS.length);
  });

  it("names the link in English on an English page", () => {
    renderClient(<ChartRow charts={CHARTS} />, { locale: "en" });
    expect(screen.getByRole("link", { name: `See the colour chart at full size: ${CHARTS[0]?.image.caption}` })).toHaveAttribute("href", CHARTS[0]?.image.src);
  });

  it("offers no choice of grid: from 1051px its four stand across", () => {
    renderClient(<ChartRow charts={CHARTS} />);
    expect(screen.queryByRole("radiogroup")).toBeNull();
    expect(screen.queryByRole("radio", { name: "Πλέγμα" })).toBeNull();
  });

  it("speaks English on an English page", () => {
    renderClient(<ChartRow charts={CHARTS} />, { locale: "en" });
    expect(screen.getByRole("heading", { level: 2, name: "Colour charts" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Row of colour charts" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next colour charts" })).toBeInTheDocument();
    expect(document.querySelector("#charts .kicker")).toHaveTextContent("4 colour charts");
  });
});

describe("on the fittings page", () => {
  it("stands after the page index and before the products, and the page index names it", () => {
    const { container } = renderClient(<CollectionPage collection={SERIES} />);
    const main = container.querySelector("main") as HTMLElement;
    const order = [...main.querySelectorAll(":scope > .section-nav, :scope > section#charts, :scope > section#products")].map((element) => element.id || "nav");
    expect(order).toEqual(["nav", "charts", "products"]);
    const index = [...main.querySelectorAll(".section-nav a")].map((link) => link.textContent);
    expect(index.slice(0, 2)).toEqual(["Χρωματολόγια", "Προϊόντα"]);
  });

  it("keeps the head's list of codes, every code in the record's order", () => {
    const { container } = renderClient(<CollectionPage collection={SERIES} />);
    const head = container.querySelector(".fb-fit-head") as HTMLElement;
    expect([...head.querySelectorAll(".fb-fit-finish__name")].map((name) => name.textContent)).toEqual(["L1013", "L9005", "M3800", "D1001", "E2000", "S1000"]);
  });

  it("shows no row and no index entry for a record without charts", () => {
    const { container } = renderClient(<CollectionPage collection={PLAIN} />);
    expect(container.querySelector("#charts")).toBeNull();
    expect([...container.querySelectorAll(".section-nav a")].map((link) => link.textContent)).not.toContain("Χρωματολόγια");
  });
});

describe("the page index's rule", () => {
  const t = (key: string): string => ({ charts: "Χρωματολόγια", products: "Προϊόντα" })[key] ?? key;
  const presence = { photos: false, configurator: false, similar: false };

  it("names the charts after the photographs and before the products, only when the record holds any", () => {
    expect(fittingsSections(SERIES, presence, t, t).map((section) => section.id)).toEqual(["charts", "products"]);
    expect(fittingsSections(PLAIN, presence, t, t).map((section) => section.id)).toEqual(["products"]);
    expect(fittingsSections({ ...SERIES, charts: [] }, presence, t, t).map((section) => section.id)).toEqual(["products"]);
  });
});
