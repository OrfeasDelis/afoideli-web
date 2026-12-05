// The data layer and a product's articles sold separately (ProductOption.separate: a handle or a rosette the product
// takes): they are not finishes of the product. The cards that carry a product's finishes (its collection's page, the
// lists that ask for them, which the listings' counts and finish filter and the search's words read) carry its own
// documented finishes alone; the product's page gives its own finishes as `finishes` and the articles, apart, as
// `separateOptions`, in the record's order, each with its group, note and material image, in the page's language; a
// product that takes none has no `separateOptions`, so its view is what it was. Every value is a test value.
import { describe, expect, it } from "vitest";
import { createContentApi } from "@/lib/content/api";
import { createMemorySource } from "@/lib/content/sources/memory";
import { contentFiles, memoryPublicFiles, setIn } from "./fixtures";
import type { Files } from "./fixtures";

const PRODUCT = "products/brand-a-product-1.json";
const SWATCH = (name: string): string => `/media/products/brand-a-product-1/${name}.webp`;
const HANDLE = { el: "Λαβή δοκιμής", en: "Test handle" };
const ROSETTE = { el: "Ροζέτα δοκιμής", en: "Test rosette" };

/** Product A1 with two finishes of its own and three articles sold separately, in two groups, all documented. */
function withArticles(): Files {
  return setIn(setIn(contentFiles(), PRODUCT, ["finishes"], [
    { id: "finish-1", name: { el: "Φινίρισμα ένα", en: "Finish one" }, swatch: null, status: "documented" },
    { id: "handle-1", name: { el: "Λαβή ένα", en: "Handle one" }, swatch: SWATCH("handle-1"), status: "documented", note: { el: "H-1", en: "H-1" }, group: HANDLE, separate: true },
    { id: "finish-2", name: "Finish two", swatch: SWATCH("finish-2"), status: "documented" },
    { id: "handle-2", name: "Handle two", swatch: SWATCH("handle-2"), status: "unknown", group: HANDLE, separate: true },
    { id: "rosette-1", name: "Rosette one", swatch: null, status: "documented", group: ROSETTE, separate: true },
  ]), PRODUCT, ["formats", 0, "codes"], { "finish-1": null });
}

function api(files: Files) {
  const publicFiles = memoryPublicFiles(Object.fromEntries(["handle-1", "finish-2", "handle-2"].map((name) => [SWATCH(name), { size: 1 }])));
  return createContentApi(createMemorySource(files, { publicFiles }), { stage: "review" });
}

describe("the cards that carry a product's finishes", () => {
  it("carry its own documented finishes alone, never an article sold separately, on its collection's page", async () => {
    const cells = (await api(withArticles()).getCollection("el", "brand-a-collection-1"))?.products.items;
    expect(cells?.find((card) => card.id === "brand-a-product-1")?.finishes).toEqual([
      { name: "Φινίρισμα ένα", swatch: null },
      { name: "Finish two", swatch: SWATCH("finish-2") },
    ]);
  });

  it("carry the same in the lists that ask for them, which the listings and the search read, in both languages", async () => {
    for (const [locale, first] of [["el", "Φινίρισμα ένα"], ["en", "Finish one"]] as const) {
      const card = (await api(withArticles()).listProducts(locale, { finishes: true })).items.find((item) => item.id === "brand-a-product-1");
      expect(card?.finishes?.map((finish) => finish.name)).toEqual([first, "Finish two"]);
    }
  });

  it("carry none for a product whose only documented options are articles sold separately, as for one that documents none", async () => {
    const files = setIn(setIn(withArticles(), PRODUCT, ["finishes", 0, "status"], "unknown"), PRODUCT, ["finishes", 2, "status"], "unavailable");
    const card = (await api(files).listProducts("el", { finishes: true })).items.find((item) => item.id === "brand-a-product-1");
    expect(card).toBeDefined();
    expect(card).not.toHaveProperty("finishes");
  });
});

describe("a product's page", () => {
  it("gives its own finishes as its finishes, and the articles sold separately apart, each with its group, in the record's order", async () => {
    const product = await api(withArticles()).getProduct("el", "brand-a-product-1");
    expect(product?.finishes.map((finish) => finish.id)).toEqual(["finish-1", "finish-2"]);
    expect(product?.separateOptions).toEqual([
      { id: "handle-1", name: "Λαβή ένα", swatch: SWATCH("handle-1"), status: "documented", note: "H-1", group: "Λαβή δοκιμής" },
      { id: "handle-2", name: "Handle two", swatch: SWATCH("handle-2"), status: "unknown", group: "Λαβή δοκιμής" },
      { id: "rosette-1", name: "Rosette one", swatch: null, status: "documented", group: "Ροζέτα δοκιμής" },
    ]);
  });

  it("speaks the page's language in the articles too", async () => {
    const product = await api(withArticles()).getProduct("en", "brand-a-product-1");
    expect(product?.separateOptions?.map((option) => [option.name, option.group])).toEqual([
      ["Handle one", "Test handle"],
      ["Handle two", "Test handle"],
      ["Rosette one", "Test rosette"],
    ]);
  });

  it("has no articles sold separately when its record names none, so its view is as it was", async () => {
    const product = await api(contentFiles()).getProduct("el", "brand-a-product-1");
    expect(product).not.toHaveProperty("separateOptions");
    expect(product?.finishes.map((finish) => finish.id)).toEqual(["finish-1", "finish-2"]);
  });

  it("gives a product all of whose options are articles sold separately no finish of its own", async () => {
    const files = setIn(setIn(withArticles(), PRODUCT, ["finishes"], [
      { id: "handle-1", name: "Handle one", swatch: null, status: "documented", group: HANDLE, separate: true },
    ]), PRODUCT, ["formats"], []);
    const product = await api(files).getProduct("el", "brand-a-product-1");
    expect(product?.finishes).toEqual([]);
    expect(product?.separateOptions?.map((option) => option.id)).toEqual(["handle-1"]);
  });
});
