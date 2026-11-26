// A fitting's record may list the uses its maker's type line names, and the fittings page (productGroups,
// components/templates/collection/fittings/model.ts) puts it in each of them. The real records: Aurelia's
// washbasin-and-bathtub mixer stands under both, Octo X's bath-shower mixers under shower and bath, in Greek and in
// English alike.
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { productGroups } from "@/components/templates/collection/fittings/model";
import { siteTranslator } from "@/components/pages/messages";
import { getCollection } from "@/lib/content";
import { LOCALES } from "@/lib/content/constants";

const groupsHolding = async (locale: (typeof LOCALES)[number], collection: string, slug: string) => {
  const view = await getCollection(locale, collection);
  return productGroups(view?.products.items ?? [], siteTranslator(locale, "site.collection"))
    .filter((group) => group.items.some((item) => item.slug === slug))
    .map((group) => group.id);
};

describe("a product in each group its record lists", () => {
  for (const locale of LOCALES) {
    it(`puts Aurelia's washbasin and bathtub mixer under washbasin and bathtub (${locale})`, async () => {
      expect(await groupsHolding(locale, "treemme-aurelia", "treemme-aurelia-rwit-2c68-cc-01")).toEqual(["basin", "bath"]);
    });

    it(`puts an Octo X bath-shower mixer under shower and bathtub, and a diverter under the rest (${locale})`, async () => {
      expect(await groupsHolding(locale, "zucchetti-octo-x", "zucchetti-zox776")).toEqual(["shower", "bath"]);
      expect(await groupsHolding(locale, "zucchetti-octo-x", "zucchetti-z94636")).toEqual(["other"]);
    });
  }
});
