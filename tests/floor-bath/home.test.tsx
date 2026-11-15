// @vitest-environment jsdom
// Round 13, task 2: Home's sections (components/floor-bath/home): the opener, the category tiles, the company band and the
// showroom cards.
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CategoriesSection, type CategoryTile } from "@/components/floor-bath/home/CategoriesSection";
import { CompanyBand } from "@/components/floor-bath/home/CompanyBand";
import { Hero, type HeroWorld } from "@/components/floor-bath/home/Hero";
import { ShowroomsSection } from "@/components/floor-bath/home/ShowroomsSection";

afterEach(cleanup);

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

describe("CompanyBand", () => {
  it("writes the counts it is given, padded to two digits", () => {
    render(<CompanyBand showroomCount={2} categoryCount={12} brandCount={7} brands={[]} partnersHref="/brands" />);
    const terms = screen.getAllByRole("term").map((term) => term.textContent);
    const details = screen.getAllByRole("definition").map((detail) => detail.textContent);
    expect(terms).toEqual(["02", "12", "07"]);
    expect(details).toEqual(["Showrooms στην Αθήνα", "Κατηγορίες προϊόντων", "Brands"]);
    expect(screen.getByRole("link", { name: "Γνωρίστε τους συνεργάτες μας" })).toHaveAttribute("href", "/brands");
  });

  it("draws a logo cell for each brand: a link when the brand has a page, a plain cell when not", () => {
    render(
      <CompanyBand
        showroomCount={2}
        categoryCount={12}
        brandCount={2}
        brands={[
          { id: "fantini", name: "Fantini", href: "/brands/fantini", logo: "/brands/fantini.svg" },
          { id: "kronos", name: "Kronos", logo: "/brands/kronos.png" },
        ]}
        partnersHref="/brands"
      />,
    );
    const grid = screen.getByRole("list", { name: "Brands" });
    expect(within(grid).getAllByRole("listitem")).toHaveLength(2);
    expect(within(grid).getByRole("link", { name: "Fantini" })).toHaveAttribute("href", "/brands/fantini");
    expect(within(grid).queryByRole("link", { name: "Kronos" })).toBeNull();
    expect(within(grid).getByAltText("Kronos")).toHaveAttribute("src", "/brands/kronos.png");
  });

  it("leaves the logo grid out when no logo file has been supplied", () => {
    render(<CompanyBand showroomCount={2} categoryCount={12} brandCount={7} brands={[]} partnersHref="/brands" />);
    expect(screen.queryByRole("list", { name: "Brands" })).toBeNull();
  });
});

describe("ShowroomsSection", () => {
  const ROOMS = [
    { id: "peristeri", name: "Περιστέρι", address: ["Οδός 1", "121 34 Περιστέρι"], href: "/showrooms/peristeri", photo: { src: "/showrooms/peristeri.jpg", width: 1600, height: 900 } },
    { id: "kolonaki", name: "Κολωνάκι", address: ["Οδός 2", "106 74 Αθήνα"], href: "/showrooms/kolonaki", photo: null },
  ] as const;

  it("shows a card for each showroom with its number, name, real address and a link to its page", () => {
    render(<ShowroomsSection showrooms={ROOMS} />);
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
    render(<ShowroomsSection showrooms={ROOMS} />);
    expect(screen.getByAltText("Το showroom στο Περιστέρι")).toBeInTheDocument();
    expect(screen.getAllByRole("img", { name: "Εικόνα σε αναμονή" })).toHaveLength(1);
  });
});
