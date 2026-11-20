// @vitest-environment jsdom
// Round 13, task 2: Home's sections (components/floor-bath/home): the opener, the category tiles, the company band with its
// sliding line of brands (the review of round 13), and the showroom cards.
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BrandLine, type LineBrand } from "@/components/floor-bath/home/BrandLine";
import { offsetToShow } from "@/components/floor-bath/home/brand-line";
import { CategoriesSection, type CategoryTile } from "@/components/floor-bath/home/CategoriesSection";
import { CompanyBand } from "@/components/floor-bath/home/CompanyBand";
import { Hero, type HeroWorld } from "@/components/floor-bath/home/Hero";
import { ShowroomsSection } from "@/components/floor-bath/home/ShowroomsSection";
import { ServicesSection } from "@/components/floor-bath/home/ServicesSection";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

/** The brand line's button, in the Greek messages (site.common.pause and play). */
const PAUSE_LABEL = "Παύση";
const PLAY_LABEL = "Αναπαραγωγή";
/** Home's sections read their words from the messages, so each renders inside the page's language (Greek unless named). */
const render = renderClient;

const WORLDS: readonly HeroWorld[] = ["Πλακάκια", "Είδη υγιεινής", "Μπαταρίες", "Κουζίνες", "Wellness"].map((label, i) => ({
  id: `world-${i}`,
  label,
  href: `/categories/world-${i}`,
  src: `/photo-${i}.jpg`,
  alt: `Φωτογραφία ${label}`,
}));

const heroLinks = [
  { label: "Όλες οι συλλογές ↗", href: "/collections" },
  { label: "Δείτε τις κατηγορίες ↗", href: "#categories" },
] as const;

const activeImage = (container: HTMLElement): HTMLElement => {
  const active = container.querySelectorAll<HTMLElement>(".fb-home-hero__image[data-active='true']");
  expect(active).toHaveLength(1);
  return active[0] as HTMLElement;
};

describe("Hero", () => {
  it("has the page's one h1, five world links in order, and the two small links", () => {
    render(<Hero title="Αφοί Δελή: πλακάκια" worlds={WORLDS} links={heroLinks} />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Αφοί Δελή: πλακάκια");
    const worlds = within(screen.getByRole("navigation", { name: "Κόσμοι προϊόντων" })).getAllByRole("link");
    expect(worlds.map((link) => link.textContent)).toEqual(["Πλακάκια", "Είδη υγιεινής", "Μπαταρίες", "Κουζίνες", "Wellness"]);
    expect(screen.getByRole("link", { name: "Όλες οι συλλογές ↗" })).toHaveAttribute("href", "/collections");
    expect(screen.getByRole("link", { name: "Δείτε τις κατηγορίες ↗" })).toHaveAttribute("href", "#categories");
  });

  it("shows the first photograph, then the one of the world hovered or focused", () => {
    const { container } = render(<Hero title="Τίτλος" worlds={WORLDS} links={heroLinks} />);
    expect(activeImage(container)).toHaveAttribute("alt", "Φωτογραφία Πλακάκια");
    fireEvent.mouseEnter(screen.getByRole("link", { name: "Μπαταρίες" }));
    expect(activeImage(container)).toHaveAttribute("alt", "Φωτογραφία Μπαταρίες");
    expect(screen.getByRole("link", { name: "Μπαταρίες" })).toHaveAttribute("data-active", "true");
    expect(screen.getByRole("link", { name: "Πλακάκια" })).toHaveAttribute("data-active", "false");
    fireEvent.focus(screen.getByRole("link", { name: "Κουζίνες" }));
    expect(activeImage(container)).toHaveAttribute("alt", "Φωτογραφία Κουζίνες");
  });

  it("hides the photographs that are not in front from assistive technology", () => {
    const { container } = render(<Hero title="Τίτλος" worlds={WORLDS} links={heroLinks} />);
    const hidden = container.querySelectorAll(".fb-home-hero__image[aria-hidden='true']");
    expect(hidden).toHaveLength(4);
  });
});

const TILES: readonly CategoryTile[] = [
  { id: "a", label: "Πλακάκια", href: "/categories/a", line: "Florim · Kronos", image: { src: "/a.jpg", width: 800, height: 600, alt: "Πλακάκι" } },
  { id: "b", label: "Μπαταρίες", href: "/categories/b", line: "", image: { src: "/b.jpg", width: 800, height: 600, alt: "Μπαταρία" } },
  { id: "c", label: "Σκίαστρα", href: "/categories/c", line: "Ceràmica Ferrés", image: null },
];

describe("CategoriesSection", () => {
  it("lists a tile for each category in order, numbered 01, 02, 03, with its link", () => {
    const { container } = render(<CategoriesSection categories={TILES} allHref="/collections" />);
    const tiles = Array.from(container.querySelectorAll<HTMLAnchorElement>(".fb-home-tile"));
    expect(tiles.map((tile) => tile.getAttribute("href"))).toEqual(["/categories/a", "/categories/b", "/categories/c"]);
    expect(tiles.map((tile) => tile.querySelector(".fb-home-tile__number")?.textContent)).toEqual(["01", "02", "03"]);
    expect(tiles.map((tile) => tile.querySelector("b")?.textContent)).toEqual(["Πλακάκια", "Μπαταρίες", "Σκίαστρα"]);
  });

  it("writes the brands' line as the deck, and none when the line is empty", () => {
    const { container } = render(<CategoriesSection categories={TILES} allHref="/collections" />);
    const tiles = Array.from(container.querySelectorAll(".fb-home-tile"));
    expect(tiles.map((tile) => tile.querySelector("i:not([aria-hidden])")?.textContent ?? null)).toEqual(["Florim · Kronos", null, "Ceràmica Ferrés"]);
  });

  it("gives each tile the span of tileSpan and shows the dark ground (no photograph) for a category without one", () => {
    const { container } = render(<CategoriesSection categories={TILES} allHref="/collections" />);
    const tiles = Array.from(container.querySelectorAll(".fb-home-tile"));
    expect(tiles.map((tile) => tile.className)).toEqual(["fb-home-tile fb-home-tile--2", "fb-home-tile fb-home-tile--2", "fb-home-tile fb-home-tile--2"]);
    expect(tiles[2]?.querySelector("img")).toBeNull();
    expect(tiles[0]?.querySelector("img")).toHaveAttribute("alt", "Πλακάκι");
  });

  it("has the section id the opener's link jumps to, its heading, and the link to every collection", () => {
    const { container } = render(<CategoriesSection categories={TILES} allHref="/collections" />);
    expect(container.querySelector("section#categories")).not.toBeNull();
    expect(screen.getByRole("heading", { level: 2, name: "Ξεκινήστε από αυτό που χρειάζεστε." })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Όλες οι συλλογές/ })).toHaveAttribute("href", "/collections");
  });
});

const LINE_BRANDS: readonly LineBrand[] = [
  { id: "fantini", name: "Fantini", href: "/brands/fantini", logo: "/brands/fantini.svg" },
  { id: "antonio-lupi", name: "Antonio Lupi", logo: "/brands/antonio-lupi.svg" },
  { id: "inda", name: "Inda" },
];

describe("CompanyBand", () => {
  it("writes the counts it is given, padded to two digits", () => {
    render(<CompanyBand showroomCount={2} categoryCount={12} brandCount={7} brands={[]} partnersHref="/brands" />);
    const terms = screen.getAllByRole("term").map((term) => term.textContent);
    const details = screen.getAllByRole("definition").map((detail) => detail.textContent);
    expect(terms).toEqual(["02", "12", "07"]);
    expect(details).toEqual(["Showrooms στην Αθήνα", "Κατηγορίες προϊόντων", "Brands"]);
    expect(screen.getByRole("link", { name: "Γνωρίστε τους συνεργάτες μας" })).toHaveAttribute("href", "/brands");
  });

  it("holds the line of brands, and leaves it out when there are none", () => {
    const { unmount } = render(<CompanyBand showroomCount={2} categoryCount={12} brandCount={3} brands={LINE_BRANDS} partnersHref="/brands" />);
    expect(within(screen.getByRole("list", { name: "Brands" })).getAllByRole("listitem")).toHaveLength(3);
    unmount();
    render(<CompanyBand showroomCount={2} categoryCount={12} brandCount={0} brands={[]} partnersHref="/brands" />);
    expect(screen.queryByRole("list", { name: "Brands" })).toBeNull();
  });
});

/** A matchMedia that answers the reduced-motion query as given. */
function stubReducedMotion(reduced: boolean): void {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("prefers-reduced-motion") ? reduced : false,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

describe("BrandLine", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("names every brand once to assistive technology, in order", () => {
    render(<BrandLine brands={LINE_BRANDS} />);
    const line = screen.getByRole("list", { name: "Brands" });
    const items = within(line).getAllByRole("listitem");
    expect(items.map((item) => item.querySelector("img")?.getAttribute("alt") ?? item.textContent)).toEqual(["Fantini", "Antonio Lupi", "Inda"]);
    expect(screen.getAllByRole("link", { name: "Fantini" })).toHaveLength(1);
    expect(screen.getAllByRole("img", { name: "Antonio Lupi" })).toHaveLength(1);
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  it("writes the line a second time for the loop, hidden from assistive technology and out of the tab order", () => {
    const { container } = render(<BrandLine brands={LINE_BRANDS} />);
    const lines = Array.from(container.querySelectorAll(".fb-home-brands__line"));
    expect(lines).toHaveLength(2);
    expect(lines[0]).not.toHaveAttribute("aria-hidden");
    expect(lines[1]).toHaveAttribute("aria-hidden", "true");
    expect(lines[1]?.querySelectorAll("li")).toHaveLength(3);
    const copyLinks = Array.from(lines[1]?.querySelectorAll("a") ?? []);
    expect(copyLinks).toHaveLength(1);
    for (const link of copyLinks) expect(link).toHaveAttribute("tabindex", "-1");
    for (const image of Array.from(lines[1]?.querySelectorAll("img") ?? [])) expect(image).toHaveAttribute("alt", "");
  });

  it("links a brand that has a page and writes one without as plain text", () => {
    render(<BrandLine brands={LINE_BRANDS} />);
    expect(screen.getByRole("link", { name: "Fantini" })).toHaveAttribute("href", "/brands/fantini");
    expect(screen.queryByRole("link", { name: "Antonio Lupi" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Inda" })).toBeNull();
    const line = screen.getByRole("list", { name: "Brands" });
    expect(within(line).getAllByRole("link")).toHaveLength(1);
  });

  it("draws the logo where one is given and sets the name in type where not", () => {
    render(<BrandLine brands={LINE_BRANDS} />);
    const line = screen.getByRole("list", { name: "Brands" });
    expect(within(line).getByRole("img", { name: "Fantini" })).toHaveAttribute("src", "/brands/fantini.svg");
    expect(within(line).getByRole("img", { name: "Antonio Lupi" })).toHaveAttribute("src", "/brands/antonio-lupi.svg");
    const inda = within(line).getByText("Inda");
    expect(inda).toHaveClass("fb-home-brand__name");
    expect(inda.closest("li")?.querySelector("img")).toBeNull();
  });

  it("gives the track the number of brands, which sets the pace of one pass", () => {
    const { container } = render(<BrandLine brands={LINE_BRANDS} />);
    expect(container.querySelector<HTMLElement>(".fb-home-brands__track")?.style.getPropertyValue("--fb-brands-count")).toBe("3");
  });

  it("is paused and started again by its button", () => {
    const { container } = render(<BrandLine brands={LINE_BRANDS} />);
    const band = container.querySelector(".fb-home-brands");
    expect(band).not.toHaveAttribute("data-paused");
    const pause = screen.getByRole("button", { name: PAUSE_LABEL });
    expect(pause).toHaveAttribute("aria-controls", "home-brands-line");
    fireEvent.click(pause);
    expect(band).toHaveAttribute("data-paused", "true");
    fireEvent.click(screen.getByRole("button", { name: PLAY_LABEL }));
    expect(band).not.toHaveAttribute("data-paused");
    expect(screen.getByRole("button", { name: PAUSE_LABEL })).toBeInTheDocument();
  });

  it("has no pause button when the visitor asks for reduced motion, since nothing moves", () => {
    stubReducedMotion(true);
    render(<BrandLine brands={LINE_BRANDS} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(within(screen.getByRole("list", { name: "Brands" })).getAllByRole("listitem")).toHaveLength(3);
  });

  it("keeps the pause button when the visitor does not ask for reduced motion", () => {
    stubReducedMotion(false);
    render(<BrandLine brands={LINE_BRANDS} />);
    expect(screen.getByRole("button", { name: PAUSE_LABEL })).toBeInTheDocument();
  });

  it("takes focus without a running slide (no Web Animations here) and leaves the line as it is", () => {
    render(<BrandLine brands={LINE_BRANDS} />);
    const link = screen.getByRole("link", { name: "Fantini" });
    link.focus();
    expect(link).toHaveFocus();
  });
});

describe("offsetToShow", () => {
  const LINE = 2000;
  const BOX = 1000;

  it("keeps the offset when the brand already shows whole", () => {
    expect(offsetToShow({ start: 600, width: 200 }, BOX, 300, LINE)).toBe(300);
  });

  it("brings a brand that lies to the left to the box's left edge", () => {
    expect(offsetToShow({ start: 400, width: 200 }, BOX, 500, LINE)).toBe(400);
    expect(offsetToShow({ start: 0, width: 200 }, BOX, 141, LINE)).toBe(0);
  });

  it("brings a brand that lies to the right to the box's right edge", () => {
    expect(offsetToShow({ start: 1700, width: 200 }, BOX, 300, LINE)).toBe(900);
  });

  it("stays within one line's width", () => {
    expect(offsetToShow({ start: 3500, width: 200 }, BOX, 0, LINE)).toBe(LINE);
  });
});

describe("ShowroomsSection", () => {
  const ROOMS = [
    { id: "peristeri", name: "Περιστέρι", address: ["Οδός 1", "121 34 Περιστέρι"], href: "/showrooms/peristeri", photo: { src: "/showrooms/peristeri.jpg", width: 1600, height: 900 } },
    { id: "kolonaki", name: "Κολωνάκι", address: ["Οδός 2", "106 74 Αθήνα"], href: "/showrooms/kolonaki", photo: null },
  ] as const;

  it("shows a card for each showroom with its number, name, real address and a link to its page", () => {
    renderClient(<ShowroomsSection showrooms={ROOMS} />);
    const first = screen.getByRole("link", { name: /Περιστέρι/ });
    expect(first).toHaveAttribute("href", "/showrooms/peristeri");
    expect(first).toHaveTextContent("Showroom 01");
    expect(first).toHaveTextContent("Οδός 1, 121 34 Περιστέρι");
    expect(first).toHaveTextContent("Προγραμματίστε επίσκεψη");
    const second = screen.getByRole("link", { name: /Κολωνάκι/ });
    expect(second).toHaveAttribute("href", "/showrooms/kolonaki");
    expect(second).toHaveTextContent("Showroom 02");
  });

  it("shows the photograph when there is one and the labelled pending frame when there is not", () => {
    renderClient(<ShowroomsSection showrooms={ROOMS} />);
    expect(screen.getByAltText("Το showroom στο Περιστέρι")).toBeInTheDocument();
    expect(screen.getAllByRole("img", { name: "Εικόνα σε αναμονή" })).toHaveLength(1);
  });
});

describe("Home's sections in English (round 17)", () => {
  const en = { locale: "en" } as const;

  it("names the worlds' navigation, the categories, the company band and the services in English", () => {
    renderClient(<Hero title="Afoi Deli: tiles" worlds={WORLDS} links={heroLinks} />, en);
    expect(screen.getByRole("navigation", { name: "Product worlds" })).toBeInTheDocument();
    cleanup();
    renderClient(<CategoriesSection categories={TILES} allHref="/en/collections" />, en);
    expect(screen.getByRole("heading", { level: 2, name: "Start with what you need." })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /All collections/ })).toHaveAttribute("href", "/en/collections");
    cleanup();
    renderClient(<CompanyBand showroomCount={2} categoryCount={12} brandCount={7} brands={LINE_BRANDS} partnersHref="/en/brands" />, en);
    expect(screen.getAllByRole("definition").map((detail) => detail.textContent)).toEqual(["Athens showrooms", "Product categories", "Brands"]);
    expect(screen.getByRole("link", { name: "Meet our partners" })).toHaveAttribute("href", "/en/brands");
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
    cleanup();
    const { container } = renderClient(<ServicesSection />, en);
    expect([...container.querySelectorAll("h3")].map((heading) => heading.textContent)).toEqual(["Material edit", "Samples & comparison", "Specification support", "Project coordination"]);
  });

  it("words the showroom cards in English, the pending frame included", () => {
    renderClient(<ShowroomsSection showrooms={[{ id: "kolonaki", name: "Kolonaki", address: ["Street 2"], href: "/en/showrooms/kolonaki", photo: null }]} />, en);
    const card = screen.getByRole("link", { name: /Kolonaki/ });
    expect(card).toHaveTextContent("Showroom 01");
    expect(card).toHaveTextContent("Plan a visit");
    expect(screen.getAllByRole("img", { name: "Image pending" })).toHaveLength(1);
  });
});
