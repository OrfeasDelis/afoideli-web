// @vitest-environment jsdom
// The Collections index (round 11, task 4): one list of every collection the catalogue lists (round 17: from the records, and
// the demo's in review), the cards the listings draw, the FilterBar with its two facets, and the navigation that leads to it; in Greek and, since round 17, in
// English, with every imported collection.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { CollectionsView, collectionFacets, loadCollectionEntries } from "@/components/prototype/CollectionsView";
import { pageHref } from "@/components/prototype/nav";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

const assist = { title: "Χρειάζεστε βοήθεια;", body: "Μιλήστε μαζί μας." };
const LABELS = { brand: "Brand", category: "Κατηγορία" };
/**
 * Every collection the index holds, in its order: the category list's, then the content layer's recommended order inside a
 * category (Nostromo before Octo X, by name). Each with its category and the page its card leads to, at its Greek address.
 * Round 17 adds each imported collection here.
 */
const COLLECTIONS: readonly (readonly [key: string, category: string, href: string])[] = [
  ["kronos-crush", "tiles", "/collections/kronos-crush"],
  ["mutina-din", "tiles", "/collections/mutina-din"],
  ["mutina-faces-figures", "tiles", "/collections/mutina-faces-figures"],
  ["kronos-giant", "tiles", "/collections/kronos-giant"],
  ["florim-glam-luxe", "tiles", "/collections/florim-glam-luxe"],
  ["kronos-kore", "tiles", "/collections/kronos-kore"],
  ["kronos-pierre-vive", "tiles", "/collections/kronos-pierre-vive"],
  ["florim-sensiterre", "tiles", "/collections/florim-sensiterre"],
  ["euval-matheria", "natural-materials", "/collections/euval-matheria"],
  ["ceramica-flaminia-app", "sanitary", "/collections/ceramica-flaminia-app"],
  ["ceramica-cielo-enjoy", "sanitary", "/collections/ceramica-cielo-enjoy"],
  ["ceramica-cielo-itaca", "sanitary", "/collections/ceramica-cielo-itaca"],
  ["treemme-aurelia", "taps", "/collections/treemme-aurelia"],
  ["fantini-nostromo", "taps", "/collections/fantini-nostromo"],
  ["zucchetti-octo-x", "taps", "/collections/zucchetti-octo-x"],
  ["zebis-smile", "furniture", "/collections/zebis-smile"],
  ["antonio-lupi-street", "furniture", "/collections/antonio-lupi-street"],
  ["inda-testadura", "furniture", "/collections/inda-testadura"],
  ["antonio-lupi-collage", "mirrors", "/collections/antonio-lupi-collage"],
  ["effe-yoku", "wellness", "/collections/effe-yoku"],
  ["tubes-terre", "radiators", "/collections/tubes-terre"],
  ["scavolini-poetica", "kitchens", "/collections/scavolini-poetica"],
  ["original-parquet-impregnati", "parquet", "/collections/original-parquet-impregnati"],
  ["4design-arch", "wall-panels", "/collections/4design-arch"],
  ["4design-bark", "wall-panels", "/collections/4design-bark"],
  ["4design-deco-laser", "wall-panels", "/collections/4design-deco-laser"],
  ["4design-geometric-cover", "wall-panels", "/collections/4design-geometric-cover"],
  ["4design-milled", "wall-panels", "/collections/4design-milled"],
  ["4design-quadra", "wall-panels", "/collections/4design-quadra"],
  ["4design-wave", "wall-panels", "/collections/4design-wave"],
  ["mutina-emisferi", "shading", "/collections/mutina-emisferi"],
  ["decor-walther-brownie", "accessories", "/collections/decor-walther-brownie"],
  ["decor-walther-crystal", "accessories", "/collections/decor-walther-crystal"],
  ["decor-walther-stone", "accessories", "/collections/decor-walther-stone"],
];
const KEYS = COLLECTIONS.map(([key]) => key);
const COUNT = COLLECTIONS.length;
/** The category facet's options: the categories of the index, each once, in the category list's order. */
const CATEGORY_LABELS = ["Πλακάκια", "Φυσικά υλικά", "Είδη υγιεινής", "Μπαταρίες", "Έπιπλα μπάνιου", "Καθρέπτες", "Wellness", "Καλοριφέρ", "Κουζίνες", "Παρκέ", "Πάνελ τοίχου", "Σκίαστρα", "Αξεσουάρ"];
const CATEGORY_LABELS_EN = ["Tiles", "Natural materials", "Sanitary ware", "Taps", "Bathroom furniture", "Mirrors", "Wellness", "Radiators", "Kitchens", "Parquet", "Wall panels", "Sunbreaks", "Accessories"];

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
