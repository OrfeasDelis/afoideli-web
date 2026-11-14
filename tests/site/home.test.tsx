// @vitest-environment jsdom
// The Home page's pieces (DECISIONS.md, round 7; reshaped in round 12: statement, browser rails, collections rail, the photograph
// between sections, and the whole page's order): the opener rotates by itself, and can be stopped (WCAG 2.2.2:
// the pause button, hover and focus; none at all under reduced motion); the category list shows a photograph of the row in
// hand; the brand band writes its line twice for the loop, hides the copy, and gives a visitor who asks for reduced motion a
// static list without the pause button.
import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BrandMarquee, type MarqueeBrand } from "@/components/site/BrandMarquee";
import { CategoryIndex, type CategoryIndexEntry } from "@/components/site/CategoryIndex";
import { HERO_INTERVAL_MS, HomeHero, nextSlide, type HeroSlide } from "@/components/site/HomeHero";
vi.mock("server-only", () => ({}));

import { loadCollectionEntries } from "@/components/prototype/CollectionsView";
import { HomeBrowse, type BrowseTile } from "@/components/prototype/HomeBrowse";
import { HomeCollections, HomeStatement, VisitBand, WideFeature } from "@/components/prototype/HomeSections";
import { HomeView } from "@/components/prototype/HomeView";
import { categoryEntries } from "@/components/prototype/categories";
import { spaceHref } from "@/components/prototype/nav";
import { SPACES, spaceTileLine } from "@/components/prototype/spaces";
import type { ShowroomView } from "@/lib/content";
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
      <HomeHero slides={SLIDES} />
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
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.queryByRole("link", { name: /^Πρώτη|^Δεύτερη/ })).toBeNull();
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

// Round 9, task 6: the Home sections between the opener and the brand band.
describe("the category list with few rows", () => {
  it("shows no side preview and keeps each row's own photograph when the list has fewer than three rows", () => {
    stubMotion(false);
    const { container } = renderClient(
      <div className="ad-page">
        <CategoryIndex entries={ENTRIES} />
      </div>,
    );
    expect(container.querySelector(".site-index")).toHaveClass("site-index--short");
    expect(container.querySelector(".site-index__preview")).toBeNull();
    expect(container.querySelectorAll(".site-index__thumb")).toHaveLength(2);
  });

  it("keeps the side preview from three rows", () => {
    stubMotion(false);
    const three = [...ENTRIES, { id: "c", label: "Γάμμα", href: "/c", line: "", image: null }];
    const { container } = renderClient(
      <div className="ad-page">
        <CategoryIndex entries={three} />
      </div>,
    );
    expect(container.querySelector(".site-index")).not.toHaveClass("site-index--short");
    expect(container.querySelector(".site-index__preview")).not.toBeNull();
  });
});

const TILES: readonly BrowseTile[] = SPACES.map((space) => ({ id: space.id, label: space.label, href: spaceHref(space.id), line: spaceTileLine(space), image: null }));
const CATEGORY_TILES: readonly BrowseTile[] = ["tiles", "sanitary", "taps", "kitchens"].map((id, index) => ({ id, label: `Κατηγορία ${id}`, href: `/c/${id}`, line: index === 3 ? "" : `Brand ${id}`, image: null }));

describe("the space tiles", () => {
  it("write the line as the count of the space's categories", () => {
    expect(TILES.map((tile) => tile.line)).toEqual(["7 κατηγορίες", "1 κατηγορία", "3 κατηγορίες", "1 κατηγορία"]);
  });
});

const hiddenRows = (container: HTMLElement): (boolean)[] => [...container.querySelectorAll(".site-rail")].map((rail) => (rail.parentElement as HTMLElement).hidden);

describe("the browser of Home", () => {
  it("is a radio group «Προβολή» with the choice by type first, over two rails of which one is hidden", () => {
    stubMotion(false);
    const { container } = renderClient(
      <div className="ad-page">
        <HomeBrowse categories={CATEGORY_TILES} spaces={TILES} />
      </div>,
    );
    const group = screen.getByRole("radiogroup", { name: /Προβολή/ });
    expect(within(group).getAllByRole("radio").map((radio) => radio.textContent)).toEqual(["Ανά είδος", "Ανά χώρο"]);
    expect(screen.getByRole("radio", { name: "Ανά είδος" })).toHaveAttribute("aria-checked", "true");
    expect(hiddenRows(container)).toEqual([false, true]);
  });

  it("switches the rails by the choice and by the arrow keys, with both rows in the page", () => {
    stubMotion(false);
    const { container } = renderClient(
      <div className="ad-page">
        <HomeBrowse categories={CATEGORY_TILES} spaces={TILES} />
      </div>,
    );
    const rows = [...container.querySelectorAll<HTMLElement>(".site-rail")];
    expect(rows.map((row) => row.querySelectorAll("li").length)).toEqual([4, 4]);
    fireEvent.click(screen.getByRole("radio", { name: "Ανά χώρο" }));
    expect(hiddenRows(container)).toEqual([true, false]);
    expect([...(rows[1] as HTMLElement).querySelectorAll("a")].map((link) => link.getAttribute("href"))).toEqual(["/spaces/bathroom", "/spaces/kitchen", "/spaces/floors-walls", "/spaces/outdoor"]);
    const chosen = screen.getByRole("radio", { name: "Ανά χώρο" });
    fireEvent.keyDown(chosen, { key: "ArrowLeft" });
    expect(screen.getByRole("radio", { name: "Ανά είδος" })).toHaveAttribute("aria-checked", "true");
    expect(hiddenRows(container)).toEqual([false, true]);
  });

  it("names its rows and writes a tile with no brands without a line", () => {
    stubMotion(false);
    const { container } = renderClient(
      <div className="ad-page">
        <HomeBrowse categories={CATEGORY_TILES} spaces={TILES} />
      </div>,
    );
    expect(screen.getByRole("region", { name: "Κατηγορίες προϊόντων", hidden: true })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Χώροι", hidden: true })).toBeInTheDocument();
    const [first] = container.querySelectorAll(".site-rail");
    const lines = [...(first as HTMLElement).querySelectorAll("article")].map((card) => card.querySelector(".ad-card__type")?.textContent ?? null);
    expect(lines).toEqual(["Brand tiles", "Brand sanitary", "Brand taps", null]);
  });
});

const COPY = { eyebrow: "Showrooms", title: "Ο τίτλος", body: "Το κείμενο.", primary: { href: "#categories", label: "Δείτε τις κατηγορίες" }, secondary: { href: "/contact#enquiry", label: "Κλείστε ραντεβού" } };

describe("the statement of Home", () => {
  it("holds the page's one h1 with the eyebrow, the paragraph and one primary button with a secondary", () => {
    const { container } = renderClient(
      <div className="ad-page">
        <HomeStatement {...COPY} />
      </div>,
    );
    const section = container.querySelector("#intro") as HTMLElement;
    expect(section).toHaveClass("site-statement--home");
    expect(within(section).getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(section.querySelector(".ad-eyebrow")).toHaveTextContent("Showrooms");
    expect(section.querySelector(".ad-body-lg")).toHaveTextContent("Το κείμενο.");
    expect(section.querySelectorAll(".ad-btn--primary")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Δείτε τις κατηγορίες" })).toHaveAttribute("href", "#categories");
    expect(screen.getByRole("link", { name: "Κλείστε ραντεβού" })).toHaveAttribute("href", "/contact#enquiry");
  });
});

describe("the collections of Home", () => {
  it("are a rail of the ten cards under a centred head with the count, and one button to the index", async () => {
    stubMotion(false);
    const entries = await loadCollectionEntries();
    const { container } = renderClient(
      <div className="ad-page">
        <HomeCollections cards={entries.map((entry) => entry.card)} />
      </div>,
    );
    expect(screen.getByRole("heading", { level: 2, name: "Συλλογές" }).closest(".site-centrehead")).not.toBeNull();
    expect(container.querySelector(".ad-resultcount")).toHaveTextContent("10 συλλογές");
    const rail = container.querySelector(".site-rail__row") as HTMLElement;
    expect(rail).toHaveAttribute("aria-label", "Συλλογές");
    expect(rail.querySelectorAll(".site-rail__item")).toHaveLength(10);
    expect(rail.closest(".site-rail")).toHaveClass("site-rail--card");
    const all = screen.getByRole("link", { name: "Όλες οι συλλογές" });
    expect(all).toHaveAttribute("href", "/collections");
    expect(all).toHaveClass("ad-btn--secondary");
  });
});

describe("the page of Home", () => {
  const rooms = [{ id: "peristeri", name: "Περιστέρι" }, { id: "kolonaki", name: "Κολωνάκι" }].map(({ id, name }) => ({ id, name, address: ["Οδός 1"], phones: ["210 1111111"], email: "a@b.gr", maps: "https://maps.example/x", hours: [{ days: "Δευ", time: "9:00" }] }) as unknown as ShowroomView);

  it("has one h1, in the statement, the sections in order, twelve categories and four spaces, and no dead link", async () => {
    stubMotion(true);
    const { container } = renderClient(await HomeView({ showrooms: rooms }));
    const h1s = container.querySelectorAll("h1");
    expect(h1s).toHaveLength(1);
    expect(h1s[0]?.closest("#intro")).not.toBeNull();
    const main = container.querySelector("main") as HTMLElement;
    const [opener, statement, browse, pause, collections] = [...main.children];
    expect(opener).toHaveClass("site-hero");
    expect(statement?.id).toBe("intro");
    expect(browse?.id).toBe("categories");
    expect(pause).toHaveClass("site-pause");
    expect(collections).toHaveAttribute("aria-labelledby", "home-collections");
    const categories = container.querySelector("#categories") as HTMLElement;
    expect(within(categories).getByRole("heading", { level: 2, name: "Προϊόντα" })).toBeInTheDocument();
    const rails = categories.querySelectorAll(".site-rail");
    expect(rails[0]?.querySelectorAll("li")).toHaveLength((await categoryEntries()).length);
    expect(rails[0]?.querySelectorAll("li")).toHaveLength(12);
    expect(rails[1]?.querySelectorAll("li")).toHaveLength(SPACES.length);
    expect(screen.getByRole("link", { name: "Δείτε τις κατηγορίες" })).toHaveAttribute("href", "#categories");
    const dead = [...container.querySelectorAll("a")].map((link) => link.getAttribute("href")).filter((href) => href === "#" || href === "/soon");
    expect(dead).toEqual([]);
    expect(screen.queryByRole("heading", { level: 2, name: "Χώροι" })).toBeNull();
  });
});

describe("the wide feature", () => {
  it("is headed by the programme's name, with a photograph at the window's edges, its facts and one arrow link to its page", () => {
    const { container } = renderClient(
      <div className="ad-page">
        <WideFeature />
      </div>,
    );
    expect(screen.getByRole("heading", { level: 2, name: /Kover Kitchen Outdoor/ })).toBeInTheDocument();
    const photograph = container.querySelector(".ad-media--3x2") as HTMLElement;
    expect(photograph).not.toBeNull();
    expect(photograph.closest(".ad-wrap")).toBeNull();
    expect(container.querySelector(".ad-shown")?.closest(".ad-wrap")).not.toBeNull();
    expect(screen.getByRole("heading", { level: 2 }).closest(".ad-wrap")).not.toBeNull();
    expect(container.querySelectorAll(".ad-specs__row").length).toBeGreaterThan(0);
    const arrow = container.querySelector("a.ad-arrowlink");
    expect(arrow).toHaveAttribute("href", "/kitchens/kover-kitchen-outdoor");
    expect(arrow).toHaveTextContent("Δείτε το Kover Kitchen Outdoor");
    expect(container.querySelector(".ad-shown")).not.toBeNull();
  });
});

const room = (id: string, name: string): ShowroomView =>
  ({ id, name, address: ["Οδός 1"], phones: ["210 1111111"], email: "a@b.gr", maps: "https://maps.example/x", hours: [{ days: "Δευ", time: "9:00" }] }) as unknown as ShowroomView;

describe("the visit band", () => {
  const photo = { src: "/showrooms/peristeri.jpg", width: 300, height: 200 };

  it("is a clay band with eyebrow, h2, one line and exactly one primary button, over both showroom cards", () => {
    const { container } = renderClient(
      <div className="ad-page">
        <VisitBand showrooms={[{ room: room("peristeri", "Περιστέρι"), photo }, { room: room("kolonaki", "Κολωνάκι"), photo: null }]} />
      </div>,
    );
    const band = container.querySelector("section");
    expect(band).toHaveClass("ad-section", "site-section--request");
    expect(screen.getByRole("heading", { level: 2, name: "Κλείστε ραντεβού σε showroom" })).toBeInTheDocument();
    const primary = container.querySelectorAll(".ad-btn--primary");
    expect(primary).toHaveLength(1);
    expect(primary[0]).toHaveTextContent("Κλείστε ραντεβού");
    expect(primary[0]).toHaveAttribute("href", "/contact#enquiry");
    expect(container.querySelectorAll(".ad-showroom")).toHaveLength(2);
  });

  it("draws a photograph frame only for a showroom that has a photograph, and no placeholder", () => {
    const { container } = renderClient(
      <div className="ad-page">
        <VisitBand showrooms={[{ room: room("peristeri", "Περιστέρι"), photo: null }, { room: room("kolonaki", "Κολωνάκι"), photo: null }]} />
      </div>,
    );
    expect(container.querySelectorAll(".site-showroom__media")).toHaveLength(0);
    expect(container.textContent).not.toContain("Εικόνα σε αναμονή");
  });

  it("draws one frame for the one photograph", () => {
    const { container } = renderClient(
      <div className="ad-page">
        <VisitBand showrooms={[{ room: room("peristeri", "Περιστέρι"), photo }, { room: room("kolonaki", "Κολωνάκι"), photo: null }]} />
      </div>,
    );
    expect(container.querySelectorAll(".site-showroom__media")).toHaveLength(1);
  });
});
