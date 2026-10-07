// @vitest-environment jsdom
// The Home page's three client pieces (DECISIONS.md, round 7): the opener rotates by itself, and can be stopped (WCAG 2.2.2:
// the pause button, hover and focus; none at all under reduced motion); the category list shows a photograph of the row in
// hand; the brand band writes its line twice for the loop, hides the copy, and gives a visitor who asks for reduced motion a
// static list without the pause button.
import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BrandMarquee, type MarqueeBrand } from "@/components/site/BrandMarquee";
import { CategoryIndex, type CategoryIndexEntry } from "@/components/site/CategoryIndex";
import { HERO_INTERVAL_MS, HomeHero, nextSlide, type HeroSlide } from "@/components/site/HomeHero";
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

const SLIDES: readonly HeroSlide[] = ["a", "b", "c"].map((id) => ({
  id,
  image: null,
  kicker: `Κατηγορία ${id}`,
  title: `Τίτλος ${id}`,
  href: `/${id}`,
  linkLabel: `Δείτε ${id}`,
}));

function renderHero(): void {
  renderClient(
    <div className="ad-page">
      <HomeHero slides={SLIDES} eyebrow="Eyebrow" title="Ο τίτλος" body="Το κείμενο." primary={{ href: "#c", label: "Πρώτη" }} secondary={{ href: "#s", label: "Δεύτερη" }} />
    </div>,
  );
}

const shownSlide = (): number => [...document.querySelectorAll<HTMLElement>(".site-hero__slide")].findIndex((slide) => slide.dataset.active === "true");

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("nextSlide", () => {
  it("wraps from the last slide to the first", () => {
    expect(nextSlide(0, 3)).toBe(1);
    expect(nextSlide(2, 3)).toBe(0);
    expect(nextSlide(0, 0)).toBe(0);
  });
});

describe("the Home opener", () => {
  it("shows the first slide and hides the others from assistive technology", () => {
    stubMotion(false);
    renderHero();
    expect(shownSlide()).toBe(0);
    const slides = [...document.querySelectorAll(".site-hero__slide")];
    expect(slides.map((slide) => slide.getAttribute("aria-hidden"))).toEqual([null, "true", "true"]);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Ο τίτλος");
  });

  it("rotates by itself and wraps", async () => {
    stubMotion(false);
    renderHero();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(HERO_INTERVAL_MS);
    });
    expect(shownSlide()).toBe(1);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(HERO_INTERVAL_MS * 2);
    });
    expect(shownSlide()).toBe(0);
  });

  it("does not start under reduced motion", async () => {
    stubMotion(true);
    renderHero();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(HERO_INTERVAL_MS * 3);
    });
    expect(shownSlide()).toBe(0);
    expect(screen.getByRole("button", { name: "Αναπαραγωγή" })).toBeInTheDocument();
  });

  it("stops with the pause button and starts again", async () => {
    stubMotion(false);
    renderHero();
    fireEvent.click(screen.getByRole("button", { name: "Παύση" }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(HERO_INTERVAL_MS * 2);
    });
    expect(shownSlide()).toBe(0);
    fireEvent.click(screen.getByRole("button", { name: "Αναπαραγωγή" }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(HERO_INTERVAL_MS);
    });
    expect(shownSlide()).toBe(1);
  });

  it("waits while the pointer is on it", async () => {
    stubMotion(false);
    renderHero();
    const hero = document.querySelector<HTMLElement>(".site-hero");
    if (hero === null) throw new Error("no opener");
    fireEvent.mouseEnter(hero);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(HERO_INTERVAL_MS * 2);
    });
    expect(shownSlide()).toBe(0);
    fireEvent.mouseLeave(hero);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(HERO_INTERVAL_MS);
    });
    expect(shownSlide()).toBe(1);
  });

  it("goes to a slide from its dot and names it", () => {
    stubMotion(false);
    renderHero();
    fireEvent.click(screen.getByRole("button", { name: "Διαφάνεια 3 από 3: Τίτλος c" }));
    expect(shownSlide()).toBe(2);
    expect(screen.getByRole("button", { name: "Διαφάνεια 3 από 3: Τίτλος c" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("link", { name: "Δείτε c" })).toHaveAttribute("href", "/c");
  });
});

const ENTRIES: readonly CategoryIndexEntry[] = [
  { id: "tiles", label: "Πλακάκια", href: "/tiles", line: "Kronos", image: null },
  { id: "parquet", label: "Παρκέ", href: "/parquet", line: "", image: null },
];

describe("the category list", () => {
  it("is one link per category, with the brands as a line", () => {
    stubMotion(false);
    renderClient(
      <div className="ad-page">
        <CategoryIndex entries={ENTRIES} />
      </div>,
    );
    const links = screen.getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual(["/tiles", "/parquet"]);
    expect(within(links[0] as HTMLElement).getByText("Kronos")).toBeInTheDocument();
  });

  it("marks the row the pointer or focus is on", () => {
    stubMotion(false);
    renderClient(
      <div className="ad-page">
        <CategoryIndex entries={ENTRIES} />
      </div>,
    );
    const [first, second] = screen.getAllByRole("link");
    expect(first).toHaveAttribute("data-active", "true");
    fireEvent.mouseEnter(second as HTMLElement);
    expect(second).toHaveAttribute("data-active", "true");
    expect(first).not.toHaveAttribute("data-active");
  });
});

const BRANDS: readonly MarqueeBrand[] = [
  { id: "zucchetti", name: "Zucchetti", href: "/brands", logo: null },
  { id: "euval", name: "Euval", href: "/brands", logo: "/brands/euval.svg" },
  { id: "fantini", name: "Fantini", logo: null },
];

describe("the category list without a page", () => {
  it("writes a row with no address as text with no arrow, and keeps the preview on the row in hand", () => {
    stubMotion(false);
    renderClient(
      <div className="ad-page">
        <CategoryIndex entries={[{ id: "a", label: "Alfa", href: "/a", line: "", image: null }, { id: "b", label: "Beta", line: "Πλακάκια", image: null }]} />
      </div>,
    );
    expect(screen.getAllByRole("link")).toHaveLength(1);
    const row = screen.getByText("Beta").closest(".site-index__row") as HTMLElement;
    expect(row.tagName).toBe("DIV");
    expect(row.querySelector(".site-index__arrow")).toBeNull();
    fireEvent.mouseEnter(row);
    expect(screen.getByRole("link")).toHaveAttribute("data-active", "true");
  });
});

describe("the brand band", () => {
  it("writes the line twice and hides the copy from assistive technology and the tab order", () => {
    stubMotion(false);
    renderClient(
      <div className="ad-page">
        <BrandMarquee title="Brands" brands={BRANDS} link={{ href: "/brands", label: "Όλα τα brands" }} />
      </div>,
    );
    const lines = [...document.querySelectorAll(".site-marquee__line")];
    expect(lines).toHaveLength(2);
    expect(lines[1]).toHaveAttribute("aria-hidden", "true");
    for (const link of lines[1]?.querySelectorAll("a") ?? []) expect(link).toHaveAttribute("tabindex", "-1");
    expect(screen.getByRole("link", { name: "Zucchetti" })).toBeInTheDocument();
  });

  it("draws a supplied logo as a mask and a missing one as the name", () => {
    stubMotion(false);
    renderClient(
      <div className="ad-page">
        <BrandMarquee title="Brands" brands={BRANDS} link={{ href: "/brands", label: "Όλα τα brands" }} />
      </div>,
    );
    const logo = document.querySelector<HTMLElement>(".site-marquee__logo");
    expect(logo?.getAttribute("style")).toContain("url(/brands/euval.svg)");
    expect(logo).toHaveAttribute("aria-label", "Euval");
  });

  it("writes a brand with no page as text, not a link, in the visible list and the hidden copy", () => {
    stubMotion(false);
    renderClient(
      <div className="ad-page">
        <BrandMarquee title="Brands" brands={BRANDS} link={{ href: "/brands", label: "Όλα τα brands" }} />
      </div>,
    );
    expect(screen.queryByRole("link", { name: "Fantini" })).toBeNull();
    const lines = [...document.querySelectorAll(".site-marquee__line")];
    for (const line of lines) {
      const item = [...line.querySelectorAll("li")].find((entry) => entry.textContent === "Fantini");
      expect(item).toBeDefined();
      expect(item?.querySelector("a")).toBeNull();
    }
    expect(lines[0]?.querySelectorAll("a")).toHaveLength(2);
  });

  it("can be paused and started again", () => {
    stubMotion(false);
    renderClient(
      <div className="ad-page">
        <BrandMarquee title="Brands" brands={BRANDS} link={{ href: "/brands", label: "Όλα τα brands" }} />
      </div>,
    );
    const band = document.querySelector<HTMLElement>(".site-marquee");
    fireEvent.click(screen.getByRole("button", { name: "Παύση" }));
    expect(band).toHaveAttribute("data-paused", "true");
    fireEvent.click(screen.getByRole("button", { name: "Αναπαραγωγή" }));
    expect(band).not.toHaveAttribute("data-paused");
  });

  it("is a static list without a pause button when the visitor asks for reduced motion", () => {
    stubMotion(true);
    renderClient(
      <div className="ad-page">
        <BrandMarquee title="Brands" brands={BRANDS} link={{ href: "/brands", label: "Όλα τα brands" }} />
      </div>,
    );
    expect(document.querySelector(".site-marquee")).toHaveAttribute("data-motion", "reduce");
    expect(screen.queryByRole("button", { name: "Παύση" })).toBeNull();
  });
});
