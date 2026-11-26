// The fittings layout (components/templates/collection/fittings/model.ts) groups a collection's products by the use their
// type line names. The rule reads Greek and English words, so an English page groups every product of the real taps
// records exactly as the Greek page does: the same groups, in the same order, holding the same products.
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { productGroups } from "@/components/templates/collection/fittings/model";
import { siteTranslator } from "@/components/pages/messages";
import { getCollection, listCollections, listProducts, type ProductCard } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";

const words = (locale: Locale) => siteTranslator(locale, "site.collection");
const grouping = (items: readonly ProductCard[], locale: Locale) => productGroups(items, words(locale)).map((group) => [group.id, group.items.map((item) => item.slug)]);

describe("the products by use, in both languages", () => {
  it("groups every taps product of the content the same way in Greek and in English", async () => {
    const [el, en] = await Promise.all([listProducts("el", { category: "taps" }), listProducts("en", { category: "taps" })]);
    expect(el.items.length).toBeGreaterThan(10);
    expect(en.items.map((item) => item.slug)).toEqual(el.items.map((item) => item.slug));
    expect(grouping(en.items, "en")).toEqual(grouping(el.items, "el"));
  });

  it("groups each taps collection's own products the same way in Greek and in English", async () => {
    const slugs = (await listCollections("el", { category: "taps" })).items.map((card) => card.slug);
    expect(slugs.length).toBeGreaterThanOrEqual(2);
    for (const slug of slugs) {
      const [el, en] = await Promise.all([getCollection("el", slug), getCollection("en", slug)]);
      expect(grouping(en?.products.items ?? [], "en"), slug).toEqual(grouping(el?.products.items ?? [], "el"));
    }
  });
});
