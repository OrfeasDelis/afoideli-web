// The six Pierre Vive decors had a demo product page each (round 11, task 2). Since round 17, wave 3 Pierre Vive is its
// maker's record: its decors are the record's products (kronos-pierre-vive-*), the demo serves no decor page and its search
// lists none, and each old address leads to the record's product (content/site/redirects.json), Mosaico 3x3, which the
// record withholds, to the collection.
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { join } from "node:path";
import { demoSearchIndex } from "@/components/ds-preview/demo/search";
import { DECOR_PAGES, decorPage, searchHref } from "@/components/prototype/demo-addresses";
import { demoProductPage } from "@/components/prototype/demo-product-view";
import { getProduct } from "@/lib/content";
import { redirectsIn, redirectTable } from "@/lib/content/redirects";

const OLD = ["vestige", "collage", "trace-mix", "papillon", "mosaico-35x15", "mosaico-3x3"];
const table = redirectTable(redirectsIn(join(import.meta.dirname, "..", "..", "content")));

describe("the Pierre Vive decors", () => {
  it("have no demo page left", () => {
    expect(DECOR_PAGES).toEqual([]);
    for (const old of OLD) {
      expect(decorPage(`pierre-vive-${old}`)).toBeUndefined();
      expect(demoProductPage(`pierre-vive-${old}`, "el")).toBeNull();
    }
  });

  it("lead from their old addresses, in both languages, to the record's products, which are served", async () => {
    for (const old of OLD) {
      const el = table.lookup(`/products/pierre-vive-${old}`, "");
      const en = table.lookup(`/en/products/pierre-vive-${old}`, "");
      expect(el, old).not.toBeNull();
      expect(en).toBe(`/en${el ?? ""}`);
      const slug = /^\/products\/(.+)$/.exec(el ?? "")?.[1];
      if (slug !== undefined) expect((await getProduct("el", slug))?.slug, old).toBe(slug);
      else expect(el).toBe("/collections/kronos-pierre-vive");
    }
  });

  it("are no result of the demo's search, which leads nowhere for them", () => {
    const names = demoSearchIndex("el").map((entry) => entry.name);
    for (const name of names.filter((entry) => entry.startsWith("Pierre Vive"))) expect(searchHref(name, "el")).toBeUndefined();
  });
});
