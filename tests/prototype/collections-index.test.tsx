// @vitest-environment jsdom
// The Collections index (round 11, task 4): one list of every collection built from the spaces' references, the cards the
// listings draw, the FilterBar with its two facets, and the navigation that leads to it.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { loadRecordCollectionRefs } from "@/components/prototype/CollectionCards";
import { CollectionsView, collectionFacets, loadCollectionEntries } from "@/components/prototype/CollectionsView";
import { HREF } from "@/components/prototype/nav";
import { allCollectionRefs, collectionCategoryId } from "@/components/prototype/spaces";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

const assist = { title: "Χρειάζεστε βοήθεια;", body: "Μιλήστε μαζί μας." };
/**
 * Every collection the index holds, in its order: the category list's, then the content layer's recommended order inside a
 * category (Nostromo before Octo X, by name). Each with its category and the page its card leads to. Round 17 adds each
 * imported collection here.
 */
const COLLECTIONS: readonly (readonly [key: string, category: string, href: string])[] = [
  ["tile:pierre-vive", "tiles", "/collections/pierre-vive"],
  ["tile:sensiterre", "tiles", "/collections/sensiterre"],
  ["record:kronos-crush", "tiles", "/collections/kronos-crush"],
  ["record:mutina-din", "tiles", "/collections/mutina-din"],
  ["record:kronos-giant", "tiles", "/collections/kronos-giant"],
  ["record:florim-glam-luxe", "tiles", "/collections/florim-glam-luxe"],
  ["record:kronos-kore", "tiles", "/collections/kronos-kore"],
  ["record:ceramica-flaminia-app", "sanitary", "/collections/ceramica-flaminia-app"],
  ["record:ceramica-cielo-enjoy", "sanitary", "/collections/ceramica-cielo-enjoy"],
  ["record:ceramica-cielo-itaca", "sanitary", HREF.itaca],
  ["record:treemme-aurelia", "taps", "/collections/treemme-aurelia"],
  ["record:fantini-nostromo", "taps", HREF.nostromo],
  ["record:zucchetti-octo-x", "taps", "/collections/zucchetti-octo-x"],
  ["record:effe-yoku", "wellness", "/collections/effe-yoku"],
  ["record:tubes-terre", "radiators", "/collections/tubes-terre"],
  ["kitchen:kover-kitchen-outdoor", "kitchens", HREF.kitchen],
  ["record:scavolini-poetica", "kitchens", HREF.poetica],
  ["record:decor-walther-accessories", "accessories", "/collections/decor-walther-accessories"],
];
const KEYS = COLLECTIONS.map(([key]) => key);
const COUNT = COLLECTIONS.length;
/** The category facet's options: the categories of the index, each once, in the category list's order. */
const CATEGORY_LABELS = ["Πλακάκια", "Είδη υγιεινής", "Μπαταρίες", "Wellness", "Καλοριφέρ", "Κουζίνες", "Αξεσουάρ"];

describe("nav addresses", () => {
  it("leads Collections to its index and the credits to their page", () => {
    expect(HREF.collections).toBe("/collections");
    expect(HREF.credits).toBe("/credits");
  });
});

describe("allCollectionRefs", () => {
  it("holds every collection once, in the order of the category list, the records read with their categories", async () => {
    const keys = allCollectionRefs(await loadRecordCollectionRefs()).map((ref) => `${ref.kind}:${ref.id}`);

    expect(keys).toEqual(KEYS);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("puts each collection in the category of its own page, a record in the category its record names", async () => {
    const categories = allCollectionRefs(await loadRecordCollectionRefs()).map((ref) => collectionCategoryId(ref));

    expect(categories).toEqual(COLLECTIONS.map(([, category]) => category));
  });
});

describe("loadCollectionEntries", () => {
  it("has a card for each, each leading to a real page and never to the shared page", async () => {
    const entries = await loadCollectionEntries();
    // Octo X's card leads to its collection page (round 15 review), no longer to the configurator's product page.
    const real = COLLECTIONS.map(([, , href]) => href);

    expect(entries).toHaveLength(COUNT);
    expect(entries.map((entry) => entry.card.props.href).sort()).toEqual([...real].sort());
  });
});

describe("collectionFacets", () => {
  it("offers Brand and Κατηγορία, each with at least two options, and no facet for fewer", async () => {
    const entries = await loadCollectionEntries();

    const facets = collectionFacets(entries);

    expect(facets.map((facet) => facet.label)).toEqual(["Brand", "Κατηγορία"]);
    for (const facet of facets) expect(facet.options.length).toBeGreaterThanOrEqual(2);
    expect(facets[1]?.options.map((option) => option.label)).toEqual(CATEGORY_LABELS);
    expect(collectionFacets(entries.slice(0, 1))).toEqual([]);
  });
});

describe("CollectionsView", () => {
  it("has one h1 «Συλλογές» in the hero with its breadcrumb and counts, a card for each and the count", async () => {
    const entries = await loadCollectionEntries();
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
    const entries = await loadCollectionEntries();
    renderClient(<CollectionsView entries={entries} assist={assist} />);

    expect(screen.getAllByRole("button", { name: /^Brand/ }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: /^Κατηγορία/ }).length).toBeGreaterThan(0);
  });

  it("links to no \"#\" and no shared page", async () => {
    const entries = await loadCollectionEntries();
    const { container } = renderClient(<CollectionsView entries={entries} assist={assist} />);

    const hrefs = [...container.querySelectorAll("a")].map((link) => link.getAttribute("href"));

    expect(hrefs.filter((href) => href === "#" || href === "/soon")).toEqual([]);
  });
});
