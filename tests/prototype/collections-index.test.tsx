// @vitest-environment jsdom
// The Collections index (round 11, task 4): one list of every collection built from the spaces' references, the cards the
// listings draw, the FilterBar with its two facets, and the navigation that leads to it.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { loadRecordCollectionRefs } from "@/components/prototype/CollectionCards";
import { CollectionsView, collectionFacets, loadCollectionEntries } from "@/components/prototype/CollectionsView";
import { pageHref } from "@/components/prototype/nav";
import { allCollectionRefs, collectionCategoryId } from "@/components/prototype/spaces";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

const assist = { title: "Χρειάζεστε βοήθεια;", body: "Μιλήστε μαζί μας." };
const LABELS = { brand: "Brand", category: "Κατηγορία" };
// The records follow the content layer's recommended order inside their category (Nostromo before Octo X, by name).
const TEN = ["tile:pierre-vive", "tile:sensiterre", "record:kronos-crush", "record:kronos-giant", "record:kronos-kore", "record:ceramica-cielo-itaca", "record:fantini-nostromo", "record:zucchetti-octo-x", "kitchen:kover-kitchen-outdoor", "record:scavolini-poetica"];

describe("nav addresses", () => {
  it("leads Collections to its index and the credits to their page", () => {
    expect(pageHref("collections", "el")).toBe("/collections");
    expect(pageHref("credits", "el")).toBe("/credits");
    expect(pageHref("collections", "en")).toBe("/en/collections");
    expect(pageHref("credits", "en")).toBe("/en/credits");
  });
});

describe("allCollectionRefs", () => {
  it("holds the ten collections once each, in the order of the category list, the records read with their categories", async () => {
    const keys = allCollectionRefs(await loadRecordCollectionRefs()).map((ref) => `${ref.kind}:${ref.id}`);

    expect(keys).toEqual(TEN);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("puts each collection in the category of its own page, a record in the category its record names", async () => {
    const categories = allCollectionRefs(await loadRecordCollectionRefs()).map((ref) => collectionCategoryId(ref));

    expect(categories).toEqual(["tiles", "tiles", "tiles", "tiles", "tiles", "sanitary", "taps", "taps", "kitchens", "kitchens"]);
  });
});

describe("loadCollectionEntries", () => {
  it("has a card for each of the ten, each leading to a real page and never to the shared page", async () => {
    const entries = await loadCollectionEntries("el");
    // Octo X's card leads to its collection page (round 15 review), no longer to the configurator's product page.
    const real = [pageHref("itaca", "el"), "/collections/zucchetti-octo-x", pageHref("nostromo", "el"), pageHref("kitchen", "el"), pageHref("poetica", "el"), "/collections/pierre-vive", "/collections/sensiterre", "/collections/kronos-kore", "/collections/kronos-giant", "/collections/kronos-crush"];

    expect(entries).toHaveLength(10);
    expect(entries.map((entry) => entry.card.props.href).sort()).toEqual([...real].sort());
  });
});

describe("collectionFacets", () => {
  it("offers Brand and Κατηγορία, each with at least two options, and no facet for fewer", async () => {
    const entries = await loadCollectionEntries("el");

    const facets = collectionFacets(entries, "el", LABELS);

    expect(facets.map((facet) => facet.label)).toEqual(["Brand", "Κατηγορία"]);
    for (const facet of facets) expect(facet.options.length).toBeGreaterThanOrEqual(2);
    expect(facets[1]?.options.map((option) => option.label)).toEqual(["Πλακάκια", "Είδη υγιεινής", "Μπαταρίες", "Κουζίνες"]);
    expect(collectionFacets(entries.slice(0, 1), "el", LABELS)).toEqual([]);
  });
});

describe("CollectionsView", () => {
  it("has one h1 «Συλλογές» in the hero with its breadcrumb and counts, ten cards and the count", async () => {
    const entries = await loadCollectionEntries("el");
    const { container } = renderClient(<CollectionsView entries={entries} assist={assist} />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Συλλογές");
    expect(container.querySelector(".fb-page-hero .kicker")).toHaveTextContent(/^10 συλλογές · \d+ brands$/);
    expect(container.querySelector('.crumb a[href="/"]')).toHaveTextContent("Αρχική");
    expect(container.querySelectorAll("article")).toHaveLength(10);
    expect(container).toHaveTextContent("10 συλλογές");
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
  it("has the same ten cards at their English addresses, its title, counts and facets in English", async () => {
    const entries = await loadCollectionEntries("en");
    expect(entries.map((entry) => `${entry.ref.kind}:${entry.ref.id}`)).toEqual((await loadCollectionEntries("el")).map((entry) => `${entry.ref.kind}:${entry.ref.id}`));
    expect(entries.every((entry) => String(entry.card.props.href).startsWith("/en/"))).toBe(true);
    expect(collectionFacets(entries, "en", { brand: "Brand", category: "Category" })[1]?.options.map((option) => option.label)).toEqual(["Tiles", "Sanitary ware", "Taps", "Kitchens"]);

    const { container } = renderClient(<CollectionsView entries={entries} assist={assist} />, { locale: "en" });
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Collections");
    expect(container.querySelector(".fb-page-hero .kicker")).toHaveTextContent(/^10 collections · \d+ brands$/);
    expect(container.querySelector('.crumb a[href="/en"]')).toHaveTextContent("Home");
    expect(screen.getAllByRole("button", { name: /^Category/ }).length).toBeGreaterThan(0);
  });
});
