// @vitest-environment jsdom
// The Collections index (round 11, task 4): one list of every collection the catalogue lists (round 17: from the records, and
// the demo's in review), the cards the listings draw, the FilterBar with its two facets, and the navigation that leads to it; in Greek and, since round 17, in
// English, with every imported collection.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { CollectionsView, collectionFacets, loadCollectionEntries } from "@/components/prototype/CollectionsView";
import { collectionPageHref, navCategories, navCategoryIds, pageHref } from "@/components/prototype/nav";
import { listCollections } from "@/lib/content";
import type { Locale } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

const assist = { title: "Χρειάζεστε βοήθεια;", body: "Μιλήστε μαζί μας." };
const LABELS = { brand: "Brand", category: "Κατηγορία" };

/**
 * Every collection the index holds, from the records (wave 8, RD-05: the 34 rows were written out by hand, and every
 * import had to add its own): each collection record filed under a category of the list, the categories in the list's
 * order, each category's records in the content layer's recommended order (Nostromo before Octo X, by name), with the
 * category its record names and the page its card leads to. Adding a collection adds its row here by itself.
 */
async function indexRows(locale: Locale): Promise<readonly (readonly [key: string, category: string, href: string])[]> {
  const rows = await Promise.all(
    navCategoryIds().map(async (category) => (await listCollections(locale, { category })).items.map((card) => [card.slug, category, collectionPageHref(card.slug, locale)] as const)),
  );
  return rows.flat();
}

const COLLECTIONS = await indexRows("el");
const KEYS = COLLECTIONS.map(([key]) => key);
const COUNT = COLLECTIONS.length;
/** The category facet's options: the categories of the index, each once, in the category list's order, by the list's own names. */
const categoryLabels = (locale: Locale): readonly string[] => {
  const held = new Set(COLLECTIONS.map(([, category]) => category));
  return navCategories(locale).filter((entry) => held.has(entry.id)).map((entry) => entry.label);
};
const CATEGORY_LABELS = categoryLabels("el");
const CATEGORY_LABELS_EN = categoryLabels("en");

describe("nav addresses", () => {
  it("leads Collections to its index and the credits to their page", () => {
    expect(pageHref("collections", "el")).toBe("/collections");
    expect(pageHref("credits", "el")).toBe("/credits");
    expect(pageHref("collections", "en")).toBe("/en/collections");
    expect(pageHref("credits", "en")).toBe("/en/credits");
  });
});

describe("the index's collections", () => {
  it("holds every collection once, in the order of the category list, the records read with their categories", async () => {
    const ids = (await loadCollectionEntries("el")).map((entry) => entry.id);

    expect(ids).toEqual(KEYS);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("opens on the tiles, and keeps the content layer's order inside a category: Nostromo before Octo X, by name", async () => {
    const ids = (await loadCollectionEntries("el")).map((entry) => entry.id);

    expect(COLLECTIONS[0]?.[1]).toBe("tiles");
    expect(ids.indexOf("fantini-nostromo")).toBeGreaterThan(-1);
    expect(ids.indexOf("fantini-nostromo")).toBeLessThan(ids.indexOf("zucchetti-octo-x"));
    expect(CATEGORY_LABELS[0]).toBe("Πλακάκια");
    expect(CATEGORY_LABELS_EN[0]).toBe("Tiles");
  });

  it("puts each collection in the category its record names", async () => {
    const categories = (await loadCollectionEntries("el")).map((entry) => entry.categoryId);

    expect(categories).toEqual(COLLECTIONS.map(([, category]) => category));
  });
});

describe("loadCollectionEntries", () => {
  it("has a card for each, each leading to a real page and never to the shared page", async () => {
    const entries = await loadCollectionEntries("el");
    // Octo X's card leads to its collection page (round 15 review), no longer to the configurator's product page.
    const real = COLLECTIONS.map(([, , href]) => href);

    expect(entries).toHaveLength(COUNT);
    expect(entries.map((entry) => entry.card.props.href).sort()).toEqual([...real].sort());
    expect(real.filter((href) => href === "#" || href === "/soon")).toEqual([]);
    expect(real).toContain(pageHref("itaca", "el"));
  });
});

describe("collectionFacets", () => {
  it("offers Brand and Κατηγορία, each with at least two options, and no facet for fewer", async () => {
    const entries = await loadCollectionEntries("el");

    const facets = collectionFacets(entries, "el", LABELS);

    expect(facets.map((facet) => facet.label)).toEqual(["Brand", "Κατηγορία"]);
    for (const facet of facets) expect(facet.options.length).toBeGreaterThanOrEqual(2);
    expect(facets[1]?.options.map((option) => option.label)).toEqual(CATEGORY_LABELS);
    expect(collectionFacets(entries.slice(0, 1), "el", LABELS)).toEqual([]);
  });
});

describe("CollectionsView", () => {
  it("has one h1 «Συλλογές» in the hero with its breadcrumb and counts, a card for each and the count", async () => {
    const entries = await loadCollectionEntries("el");
    const { container } = renderClient(<CollectionsView entries={entries} assist={assist} />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Συλλογές");
    expect(container.querySelector(".fb-page-hero .kicker")).toHaveTextContent(new RegExp(`^${COUNT} συλλογές · \\d+ brands$`));
    expect(container.querySelector('.crumb a[href="/"]')).toHaveTextContent("Αρχική");
    expect(container.querySelectorAll("article")).toHaveLength(COUNT);
    expect(container).toHaveTextContent(`${COUNT} συλλογές`);
    expect(container).not.toHaveTextContent("[PLACEHOLDER]");
  });

  it("shows both facets as filter buttons", async () => {
    const entries = await loadCollectionEntries("el");
    renderClient(<CollectionsView entries={entries} assist={assist} />);

    expect(screen.getAllByRole("button", { name: /^Brand/ }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: /^Κατηγορία/ }).length).toBeGreaterThan(0);
  });

  it("links to no \"#\" and no shared page", async () => {
    const entries = await loadCollectionEntries("el");
    const { container } = renderClient(<CollectionsView entries={entries} assist={assist} />);

    const hrefs = [...container.querySelectorAll("a")].map((link) => link.getAttribute("href"));

    expect(hrefs.filter((href) => href === "#" || href === "/soon")).toEqual([]);
  });
});

describe("the Collections index in English (round 17)", () => {
  it("has the same cards at their English addresses, its title, counts and facets in English", async () => {
    const entries = await loadCollectionEntries("en");
    expect(entries.map((entry) => entry.id)).toEqual((await loadCollectionEntries("el")).map((entry) => entry.id));
    expect(entries.map((entry) => entry.card.props.href).sort()).toEqual(COLLECTIONS.map(([, , href]) => `/en${href}`).sort());
    expect(collectionFacets(entries, "en", { brand: "Brand", category: "Category" })[1]?.options.map((option) => option.label)).toEqual(CATEGORY_LABELS_EN);

    const { container } = renderClient(<CollectionsView entries={entries} assist={assist} />, { locale: "en" });
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Collections");
    expect(container.querySelector(".fb-page-hero .kicker")).toHaveTextContent(new RegExp(`^${COUNT} collections · \\d+ brands$`));
    expect(container.querySelector('.crumb a[href="/en"]')).toHaveTextContent("Home");
    expect(screen.getAllByRole("button", { name: /^Category/ }).length).toBeGreaterThan(0);
  });
});
