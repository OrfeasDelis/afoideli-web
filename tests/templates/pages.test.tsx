// @vitest-environment jsdom
// The page hero (components/templates/PageHero.tsx), the brand directory (link or plain cell) and the breadcrumb trails
// of the index pages (components/pages/trails.ts).
import "@testing-library/jest-dom/vitest";
import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { BrandDirectory } from "@/components/templates/brand/BrandDirectory";
import { PageHero } from "@/components/templates/PageHero";
import { siteTranslator } from "@/components/pages/messages";
import { brandsTrail, categoryTrail, countLabel, homeTrail, showroomsTrail } from "@/components/pages/trails";
import { renderClient } from "../behaviour/render-client.tsx";

const common = siteTranslator("el", "site.common");
const BRANDS_TRAIL = brandsTrail("el", common);
const HOME_TRAIL = homeTrail("el", common);
const SHOWROOMS_TRAIL = showroomsTrail("el", common);

afterEach(cleanup);

describe("PageHero", () => {
  it("has one h1, the kicker and the deck, and the breadcrumb with every ancestor linked and the page as text", () => {
    renderClient(<PageHero trail={BRANDS_TRAIL} kicker="17 brands" title="Zucchetti" deck="Μπαταρίες" />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Zucchetti");
    const crumb = screen.getByRole("navigation", { name: "Διαδρομή πλοήγησης" });
    expect(within(crumb).getByRole("link", { name: "Αρχική" })).toHaveAttribute("href", "/");
    expect(within(crumb).getByRole("link", { name: "Brands" })).toHaveAttribute("href", "/brands");
    expect(crumb.querySelector('[aria-current="page"]')).toHaveTextContent("Zucchetti");
    expect(screen.getByText("17 brands")).toBeInTheDocument();
    expect(screen.getByText("Μπαταρίες")).toBeInTheDocument();
  });

  it("names the current page apart from the title when asked, and leaves the breadcrumb out with no trail", () => {
    const { container } = renderClient(<PageHero trail={HOME_TRAIL} current="Όψη terrazzo" title="Πλακάκια" variant="split" />);
    expect(container.querySelector('[aria-current="page"]')).toHaveTextContent("Όψη terrazzo");
    cleanup();
    const bare = renderClient(<PageHero title="Η σελίδα δεν βρέθηκε" />);
    expect(bare.container.querySelector(".crumb")).toBeNull();
  });

  it("draws no empty kicker or deck", () => {
    const { container } = renderClient(<PageHero title="Showrooms" />);
    expect(container.querySelector(".kicker")).toBeNull();
    expect(container.querySelector(".fb-page-hero__deck")).toBeNull();
  });
});

describe("the trails", () => {
  it("start at Αρχική and give every ancestor an address", () => {
    expect(HOME_TRAIL).toEqual([{ href: "/", label: "Αρχική" }]);
    expect(BRANDS_TRAIL.map((link) => link.href)).toEqual(["/", "/brands"]);
    expect(SHOWROOMS_TRAIL.map((link) => link.href)).toEqual(["/", "/showrooms"]);
    expect(categoryTrail("tiles", "el", common).map((link) => link.href)).toEqual(["/", "/categories/tiles"]);
  });

  it("are in English on English pages, every ancestor at its English address (round 17)", () => {
    const english = siteTranslator("en", "site.common");
    expect(homeTrail("en", english)).toEqual([{ href: "/en", label: "Home" }]);
    expect(brandsTrail("en", english)).toEqual([
      { href: "/en", label: "Home" },
      { href: "/en/brands", label: "Brands" },
    ]);
    expect(showroomsTrail("en", english).map((link) => link.href)).toEqual(["/en", "/en/showrooms"]);
    expect(categoryTrail("tiles", "en", english)).toEqual([
      { href: "/en", label: "Home" },
      { href: "/en/categories/tiles", label: "Tiles" },
    ]);
  });

  it("writes a real count with its unit", () => {
    const unit = { one: "συλλογή", other: "συλλογές" };
    expect(countLabel(1, unit)).toBe("1 συλλογή");
    expect(countLabel(0, unit)).toBe("0 συλλογές");
    expect(countLabel(10, unit)).toBe("10 συλλογές");
    expect(countLabel(1, { one: "collection", other: "collections" })).toBe("1 collection");
  });
});

describe("BrandDirectory", () => {
  const brands = [
    { id: "zucchetti", name: "Zucchetti", line: "Μπαταρίες", logo: "/brands/zucchetti.svg", href: "/brands/zucchetti" },
    { id: "fima", name: "Fima", line: "Μπαταρίες" },
  ];

  it("makes a link of a brand with a page and a plain cell of one without", () => {
    const { container } = renderClient(<BrandDirectory brands={brands} />);
    const links = [...container.querySelectorAll("a.brand-card")];
    expect(links.map((link) => link.getAttribute("href"))).toEqual(["/brands/zucchetti"]);
    const plain = container.querySelector("div.brand-card");
    expect(plain).toHaveTextContent("Fima");
    expect(plain?.querySelector("a")).toBeNull();
    expect(plain).not.toHaveTextContent("Δείτε τη σελίδα");
  });

  it("words its link and names its list in English on English pages (round 17)", () => {
    const { container } = renderClient(<BrandDirectory brands={[{ ...brands[0], href: "/en/brands/zucchetti", line: "Taps" }]} />, { locale: "en" });
    expect(container.querySelector(".brand-card-link")).toHaveTextContent("See the page");
    expect(screen.getByRole("region", { name: "Brands" })).toBeInTheDocument();
  });

  it("numbers the cells, shows the logo where a file exists and no empty well where none does (A-10)", () => {
    const { container } = renderClient(<BrandDirectory brands={brands} />);
    const cells = [...container.querySelectorAll(".brand-card")];
    expect(cells[0]?.querySelector(".brand-card-meta")).toHaveTextContent("01 / 02Μπαταρίες");
    expect(cells[0]?.querySelector("img")).toHaveAttribute("src", "/brands/zucchetti.svg");
    expect(cells[1]?.querySelector("img")).toBeNull();
    expect(cells[1]?.querySelector(".brand-card-logo")).toBeNull();
    expect(cells[1]?.textContent?.match(/Fima/g)).toHaveLength(1);
    expect(within(cells[1] as HTMLElement).getByRole("heading", { level: 2, name: "Fima" })).toBeInTheDocument();
  });
});
