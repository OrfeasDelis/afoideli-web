// How the menu panel's and the footer's lists are arranged from the site's own lists (components/pages/shell-data.ts):
// the products panel's columns, the library, the spaces, the showrooms and the enquiry, in the page's language.
import { describe, expect, it } from "vitest";
import { categoryNavLinks, productsPanelColumns } from "@/components/pages/nav";
import { footerColumns, menuData, type ShellLabels, type ShellShowroom } from "@/components/pages/shell-data";

const LABELS: ShellLabels = {
  allProducts: "Όλα τα προϊόντα",
  allCollections: "Όλες οι συλλογές",
  collections: "Συλλογές",
  brands: "Brands",
  showrooms: "Showrooms",
  contact: "Επικοινωνία",
  library: "Βιβλιοθήκη",
  spaces: "Χώροι",
  startEnquiry: "Στείλτε αίτημα ↗",
  products: "Προϊόντα",
  visit: "Επίσκεψη",
  planVisit: "Κλείστε ραντεβού ↗",
  contactLink: "Επικοινωνία ↗",
  credits: "Πηγές φωτογραφιών",
};
const ROOMS: readonly ShellShowroom[] = [
  { id: "peristeri", name: "Περιστέρι", address: ["Θηβών 196", "121 34 Περιστέρι"] },
  { id: "kolonaki", name: "Κολωνάκι", address: ["Σκουφά 1"] },
];

describe("menuData", () => {
  const menu = menuData(LABELS, productsPanelColumns("el"), [{ href: "/spaces/bathroom", label: "Μπάνιο" }], ROOMS, "el");

  it("carries the old Products panel's columns and categories, with their links", () => {
    const source = productsPanelColumns("el");
    expect(menu.columns).toHaveLength(source.length);
    expect(menu.columns.map((column) => column.map((group) => group.title.label))).toEqual(source.map((column) => column.map((group) => group.title.label)));
    expect(menu.columns.flat().every((group) => group.id !== "")).toBe(true);
  });

  it("lists the library as the old header did, then the spaces, the showrooms' pages and the enquiry", () => {
    // Moodboard is to be built later, so by the owner's decision the library does not link it.
    expect(menu.library.links.map((link) => link.href)).toEqual(["/collections", "/brands", "/showrooms", "/contact"]);
    expect(menu.spaces.links).toEqual([{ href: "/spaces/bathroom", label: "Μπάνιο" }]);
    expect(menu.showrooms.links).toEqual([
      { href: "/showrooms/peristeri", label: "Περιστέρι ↗" },
      { href: "/showrooms/kolonaki", label: "Κολωνάκι ↗" },
    ]);
    expect(menu.enquiry).toEqual({ href: "/contact#enquiry", label: "Στείλτε αίτημα ↗" });
    expect(menu.allProducts.href).toBe("/#categories");
  });

  it("gives no row a count", () => {
    expect(menu.columns.flat().flatMap((group) => group.links).every((link) => link.meta === undefined)).toBe(true);
  });
});

describe("footerColumns", () => {
  const columns = footerColumns(LABELS, categoryNavLinks("el"), ROOMS, "afoideli.example", "el");

  it("has the four columns: products, library, visit, contact", () => {
    expect(columns.map((column) => column.title)).toEqual(["Προϊόντα", "Βιβλιοθήκη", "Επίσκεψη", "Επικοινωνία"]);
  });

  it("lists the collections and the brands in the library, and no Moodboard, which is built later (D-06, round 17)", () => {
    expect(columns[1].links.map((link) => link.href)).toEqual(["/collections", "/brands"]);
  });

  it("lists every category and then all products", () => {
    const links = columns[0].links;
    expect(links.slice(0, -1)).toEqual(categoryNavLinks("el"));
    expect(links.at(-1)).toEqual({ href: "/#categories", label: "Όλα τα προϊόντα" });
  });

  it("gives each showroom its address line, then the visit link", () => {
    expect(columns[2].links).toEqual([
      { href: "/showrooms/peristeri", label: "Περιστέρι", meta: "Θηβών 196, 121 34 Περιστέρι" },
      { href: "/showrooms/kolonaki", label: "Κολωνάκι", meta: "Σκουφά 1" },
      { href: "/contact", label: "Κλείστε ραντεβού ↗" },
    ]);
  });

  it("ends with the contact link, the company's web address as an external link and the photograph credits", () => {
    expect(columns[3].links).toEqual([
      { href: "/contact", label: "Επικοινωνία ↗" },
      { href: "https://afoideli.example", label: "afoideli.example", external: true },
      { href: "/credits", label: "Πηγές φωτογραφιών" },
    ]);
  });
});

describe("in English (round 17)", () => {
  const menu = menuData(LABELS, productsPanelColumns("en"), [{ href: "/en/spaces/bathroom", label: "Bathroom" }], ROOMS, "en");
  const columns = footerColumns(LABELS, categoryNavLinks("en"), ROOMS, "afoideli.example", "en");

  it("leads every menu and footer link to the English page", () => {
    expect(menu.library.links.map((link) => link.href)).toEqual(["/en/collections", "/en/brands", "/en/showrooms", "/en/contact"]);
    expect(menu.showrooms.links.map((link) => link.href)).toEqual(["/en/showrooms/peristeri", "/en/showrooms/kolonaki"]);
    expect(menu.enquiry.href).toBe("/en/contact#enquiry");
    expect(menu.allProducts.href).toBe("/en#categories");
    const internal = columns.flatMap((column) => column.links).filter((link) => !("external" in link && link.external));
    expect(internal.every((link) => link.href === "/en" || /^\/en[/#]/u.test(link.href))).toBe(true);
    expect(columns[0].links.slice(0, -1)).toEqual(categoryNavLinks("en"));
  });
});
