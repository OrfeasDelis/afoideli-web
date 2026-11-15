// Round 13, task 1: how the prototype's menu and footer lists are arranged from the site's own lists (components/prototype/shell-data.ts).
import { describe, expect, it } from "vitest";
import { categoryNavLinks, productsPanelColumns } from "@/components/prototype/nav";
import { footerColumns, menuData, type ShellLabels, type ShellShowroom } from "@/components/prototype/shell-data";

const LABELS: ShellLabels = {
  allProducts: "Όλα τα προϊόντα",
  allCollections: "Όλες οι συλλογές",
  collections: "Συλλογές",
  brands: "Brands",
  moodboard: "Moodboard",
  showrooms: "Showrooms",
  contact: "Επικοινωνία",
  library: "Βιβλιοθήκη",
  spaces: "Χώροι",
  startEnquiry: "Στείλτε αίτημα ↗",
  products: "Προϊόντα",
  visit: "Επίσκεψη",
  planVisit: "Σχεδιάστε μια επίσκεψη ↗",
  contactLink: "Επικοινωνία ↗",
  credits: "Πηγές φωτογραφιών",
};
const ROOMS: readonly ShellShowroom[] = [
  { id: "peristeri", name: "Περιστέρι", address: ["Θηβών 196", "121 34 Περιστέρι"] },
  { id: "kolonaki", name: "Κολωνάκι", address: ["Σκουφά 1"] },
];

describe("menuData", () => {
  const menu = menuData(LABELS, productsPanelColumns(), [{ href: "/spaces/bathroom", label: "Μπάνιο" }], ROOMS);

  it("carries the old Products panel's columns and categories, with their links", () => {
    const source = productsPanelColumns();
    expect(menu.columns).toHaveLength(source.length);
    expect(menu.columns.map((column) => column.map((group) => group.title.label))).toEqual(source.map((column) => column.map((group) => group.title.label)));
    expect(menu.columns.flat().every((group) => group.id !== "")).toBe(true);
  });

  it("lists the library as the old header did, then the spaces, the showrooms' pages and the enquiry", () => {
    expect(menu.library.links.map((link) => link.href)).toEqual(["/collections", "/brands", "/soon", "/showrooms", "/contact"]);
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
  const columns = footerColumns(LABELS, categoryNavLinks(), ROOMS, "afoideli.example");

  it("has the four columns: products, library, visit, contact", () => {
    expect(columns.map((column) => column.title)).toEqual(["Προϊόντα", "Βιβλιοθήκη", "Επίσκεψη", "Επικοινωνία"]);
  });

  it("lists every category and then all products", () => {
    const links = columns[0].links;
    expect(links.slice(0, -1)).toEqual(categoryNavLinks());
    expect(links.at(-1)).toEqual({ href: "/#categories", label: "Όλα τα προϊόντα" });
  });

  it("gives each showroom its address line, then the visit link", () => {
    expect(columns[2].links).toEqual([
      { href: "/showrooms/peristeri", label: "Περιστέρι", meta: "Θηβών 196, 121 34 Περιστέρι" },
      { href: "/showrooms/kolonaki", label: "Κολωνάκι", meta: "Σκουφά 1" },
      { href: "/contact", label: "Σχεδιάστε μια επίσκεψη ↗" },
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
