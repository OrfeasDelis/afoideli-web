// @vitest-environment jsdom
// The results page, /search?q=…, lists every match of a query, matched on the server as the header's field matches in
// the browser, grouped as the document orders them (brands, then collections, then products), each drawn by the
// listings' own components: the brand directory's cells, the collection cards, the model cards, each group's first
// eight and then «Εμφάνιση όλων (n)», as the listings show long groups. One h1; the count and the query over it; a
// search form that works without scripts; a query that finds nothing says so in the component library's words. The
// queries come from the document, so no record is named here.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ usePathname: () => "/search", useRouter: () => ({ push: vi.fn() }), notFound: vi.fn() }));
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn() }));

import SearchRoute, { generateMetadata } from "@/app/[locale]/(site)/search/page";
import { MAX_QUERY_LENGTH, readQuery, searchResults } from "@/components/pages/search-results";
import { SearchResultsView } from "@/components/pages/SearchResultsView";
import { siteSearchDocument } from "@/components/pages/site-search";
import { findAll, prepareSearch } from "@/lib/search/match";
import type { SearchDocument, SearchEntry, SearchKind } from "@/lib/search/document";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

/** A word of the document's product lines that finds more products than a group shows at first. */
function manyProductsWord(document: SearchDocument): string {
  const prepared = prepareSearch(document);
  const words = [...new Set(document.entries.filter((entry) => entry.kind === "product").flatMap((entry) => entry.meta.split(/[\s·,]+/u)))].filter((word) => word.length >= 5);
  const word = words.find((candidate) => findAll(prepared, candidate).filter((entry) => entry.kind === "product").length > 8);
  if (word === undefined) throw new Error("no word of the products' lines finds more than eight products");
  return word;
}

const byKind = (entries: readonly SearchEntry[], kind: SearchKind): readonly SearchEntry[] => entries.filter((entry) => entry.kind === kind);

async function page(locale: "el" | "en", query: string): Promise<HTMLElement> {
  const results = await searchResults(locale, query);
  return renderClient(<SearchResultsView results={results} />, { locale }).container;
}

describe("the results page", () => {
  it("lists every match, each once, grouped by kind, with the true count", async () => {
    const document = await siteSearchDocument("el");
    const query = manyProductsWord(document);
    const matches = findAll(prepareSearch(document), query);
    const results = await searchResults("el", query);
    expect(results.total).toBe(matches.length);
    const container = await page("el", query);
    const hrefs = [...container.querySelectorAll("main a[href]")].map((link) => link.getAttribute("href"));
    for (const match of matches) expect(hrefs.filter((href) => href === match.href), match.href).toHaveLength(1);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Αναζήτηση");
    expect(container).toHaveTextContent(`${matches.length} αποτελέσματα για «${query}»`);
    const products = screen.getByRole("heading", { level: 2, name: "Προϊόντα" }).closest("section") as HTMLElement;
    const productCount = byKind(matches, "product").length;
    expect(within(products).getByText(`${productCount} προϊόντα`)).toBeInTheDocument();
  });

  it("shows each group's first eight, then the rest behind «Εμφάνιση όλων (n)»", async () => {
    const document = await siteSearchDocument("el");
    const query = manyProductsWord(document);
    const products = byKind(findAll(prepareSearch(document), query), "product");
    await page("el", query);
    const section = screen.getByRole("heading", { level: 2, name: "Προϊόντα" }).closest("section") as HTMLElement;
    const rest = section.querySelector("details.fb-rest") as HTMLElement;
    expect(within(rest).getByText(`Εμφάνιση όλων (${products.length})`)).toBeInTheDocument();
    const first = [...section.querySelectorAll(":scope .ad-grid--models")][0] as HTMLElement;
    expect(first.closest("details")).toBeNull();
    expect(first.querySelectorAll("a[href]")).toHaveLength(8);
  });

  it("holds a search form that works without scripts, with the query in its field", async () => {
    const document = await siteSearchDocument("el");
    const query = manyProductsWord(document);
    await page("el", query);
    const form = screen.getByRole("search");
    expect(form).toHaveAttribute("action", "/search");
    expect(form).toHaveAttribute("method", "get");
    const field = within(form).getByRole("searchbox", { name: "Αναζήτηση προϊόντων, συλλογών και brands" });
    expect(field).toHaveAttribute("name", "q");
    expect(field).toHaveValue(query);
    expect(within(form).getByRole("button", { name: "Αναζήτηση" })).toHaveAttribute("type", "submit");
  });

  it("draws a brand as a cell of the brand directory, under its own heading, in one region named «Brands»", async () => {
    const document = await siteSearchDocument("el");
    const brand = document.entries.find((entry) => entry.kind === "brand");
    if (brand === undefined) throw new Error("the document holds no brand");
    const results = await searchResults("el", brand.name);
    const container = await page("el", brand.name);
    expect(screen.getByRole("heading", { level: 2, name: "Brands" })).toBeInTheDocument();
    expect(container).toHaveTextContent(`${results.brands.length} ${results.brands.length === 1 ? "brand" : "brands"}`);
    expect(screen.getAllByRole("region", { name: "Brands" })).toHaveLength(1);
    expect(container.querySelector(`.brand-directory a[href="${brand.href}"]`)).not.toBeNull();
  });

  it("says so, in the original design package's words, when nothing is found, and leads to a visit", async () => {
    const container = await page("el", "zzqqxxjj");
    expect(container.querySelectorAll("section .ad-grid")).toHaveLength(0);
    expect(container).toHaveTextContent("Κανένα αποτέλεσμα για «zzqqxxjj».");
    const visit = screen.getByRole("link", { name: "ρωτήστε έναν σύμβουλο" });
    expect(visit).toHaveAttribute("href", "/contact");
    // The component library's link in running text, underlined, as the accessibility rules ask of links and as its own
    // search panel draws it.
    expect(visit).toHaveClass("ad-link");
  });

  it("shows the form alone for an empty query", async () => {
    const container = await page("el", "   ");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Αναζήτηση");
    expect(container.querySelectorAll("h2")).toHaveLength(0);
    expect(container).not.toHaveTextContent("Κανένα αποτέλεσμα");
  });

  it("is the same page in English, under /en", async () => {
    const document = await siteSearchDocument("en");
    const query = manyProductsWord(document);
    const matches = findAll(prepareSearch(document), query);
    const container = await page("en", query);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Search");
    expect(container).toHaveTextContent(`${matches.length} results for «${query}»`);
    expect(screen.getByRole("search")).toHaveAttribute("action", "/en/search");
    const hrefs = [...container.querySelectorAll("main a[href]")].map((link) => link.getAttribute("href") ?? "");
    for (const match of matches) expect(hrefs).toContain(match.href);
    expect(match(matches)).toBe(true);
  });
});

describe("the results page's address", () => {
  it("is named «Αναζήτηση», canonical without its query, and never indexed", async () => {
    const meta = await generateMetadata({ params: Promise.resolve({ locale: "el" }) });
    expect(meta.title).toBe("Αναζήτηση");
    expect(meta.robots).toEqual({ index: false, follow: false });
    expect(meta.alternates?.canonical).toBe("/search");
    expect((await generateMetadata({ params: Promise.resolve({ locale: "en" }) })).alternates?.canonical).toBe("/en/search");
  });

  it("reads the first q, trimmed and cut to its length, and nothing else of the address", async () => {
    expect(readQuery(undefined)).toBe("");
    expect(readQuery(["  πρώτο ", "δεύτερο"])).toBe("πρώτο");
    expect(Array.from(readQuery("α".repeat(MAX_QUERY_LENGTH + 50)))).toHaveLength(MAX_QUERY_LENGTH);
    const element = await SearchRoute({ params: Promise.resolve({ locale: "el" }), searchParams: Promise.resolve({ q: ["zzqqxxjj", "x"] }) });
    renderClient(element, { locale: "el" });
    expect(screen.getByRole("searchbox")).toHaveValue("zzqqxxjj");
  });
});

/** Every match of an English document leads to an English page. */
function match(entries: readonly SearchEntry[]): boolean {
  return entries.every((entry) => entry.href.startsWith("/en/"));
}
