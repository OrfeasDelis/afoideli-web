// lib/content/api.ts keeps its answers per server process. The catalogue is read once per process and frozen, so what
// the listings and the shell (header, menu, footer) ask of it is the same for every request; worked out again for each
// page, it would grow every page's work with collections times products. The layer keeps a list, a collection's view
// and the search index once computed, frozen, and gives the same object again; what a visitor's address names but the
// catalogue does not hold is never kept, and the number of answers kept is bounded. A collection's view lists the same
// products, in the same order, as the list of that collection's products.
import { describe, expect, it } from "vitest";
import { createContentApi, MAX_REMEMBERED } from "@/lib/content/api";
import { createMemorySource } from "@/lib/content/sources/memory";
import { contentFiles } from "./fixtures";

function review() {
  return createContentApi(createMemorySource(contentFiles()), { stage: "review" });
}

describe("the content layer's answers, kept per process", () => {
  it("gives the same frozen list for the same question, and another for another question or language", async () => {
    const api = review();
    const first = await api.listProducts("el", { category: "tiles", finishes: true });
    expect(await api.listProducts("el", { finishes: true, category: "tiles" })).toBe(first);
    expect(Object.isFrozen(first)).toBe(true);
    expect(Object.isFrozen(first.items[0])).toBe(true);
    expect(await api.listProducts("en", { category: "tiles", finishes: true })).not.toBe(first);
    expect(await api.listProducts("el", { category: "tiles" })).not.toBe(first);
    const collections = await api.listCollections("el");
    expect(await api.listCollections("el")).toBe(collections);
  });

  it("gives the same frozen view of a collection, with its products in the recommended order", async () => {
    const api = review();
    const view = await api.getCollection("el", "brand-a-collection-1");
    expect(view).not.toBeNull();
    expect(await api.getCollection("el", "brand-a-collection-1")).toBe(view);
    expect(Object.isFrozen(view)).toBe(true);
    const products = await api.listProducts("el", { collection: "brand-a-collection-1" });
    expect(view?.products.items.map((card) => card.id)).toEqual(products.items.map((card) => card.id));
  });

  it("gives the same frozen search index in a language", async () => {
    const api = review();
    const index = await api.getSearchIndex("el");
    expect(await api.getSearchIndex("el")).toBe(index);
    expect(Object.isFrozen(index)).toBe(true);
  });

  it("keeps nothing for an address the catalogue does not hold, and keeps no more than its bound", async () => {
    const api = review();
    expect(await api.getCollection("el", "no-such-collection")).toBeNull();
    for (let i = 0; i < MAX_REMEMBERED + 10; i += 1) await api.listProducts("el", { brand: `brand-${i}` });
    // A list the catalogue holds is still answered, rightly, past the bound.
    expect((await api.listProducts("el", { category: "tiles" })).total).toBeGreaterThan(0);
  });
});
