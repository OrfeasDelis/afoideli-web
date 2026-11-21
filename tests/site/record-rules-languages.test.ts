// The rules that read a collection record's own text (round 17): which sections a page has, what its head states as facts
// and as sentences, whether it names data the source lacks, the designer it states under the name, and the uses its
// products are grouped by. They read Greek and English alike, so every collection record the site serves, the imported
// ones included, makes the same page in both languages: the same sections, the same number of facts and sentences, the
// same groups of the same products.
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { designerOf, finishesShown, fittingsStatements, productGroups } from "@/components/floor-bath/collection/fittings/model";
import { collectionSections, familyOf, headStatements, missingNote } from "@/components/floor-bath/collection/model";
import { siteTranslator } from "@/components/prototype/messages";
import { getCollection, listSlugs, type Application, type CollectionView } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";

const words = (locale: Locale) => ({ t: siteTranslator(locale, "site.collection"), common: siteTranslator(locale, "site.common") });
const appLabel = (application: Application): string => application;

/** What a page makes of a record, without its words: the section ids, the counts of facts and sentences, the groups. */
function shape(view: CollectionView, locale: Locale) {
  const { t, common } = words(locale);
  const head = headStatements(view, appLabel, t);
  const fittings = familyOf(view.category).layout === "fittings" ? fittingsStatements(view, appLabel, t) : null;
  return {
    sections: collectionSections(view, { configurator: false }, t, common).map((section) => section.id),
    facts: head.facts.length,
    // A count is the same number in both languages; any other value is the record's own words in each. A long value takes a
    // row of its own after the short ones (arrangeFacts), and length differs between the languages, so the order may too.
    counts: head.facts.map((fact) => (/^\d+$/u.test(fact.value) ? fact.value : "words")).sort(),
    notes: head.notes.length,
    missing: missingNote(view, t, common) !== undefined,
    designer: designerOf(view)?.value ?? null,
    fittings: fittings === null ? null : { facts: fittings.facts.length, notes: fittings.notes.length },
    // Round 17: each family's own layout and grouping (sanitary ware by piece), and how many finishes its head shows first.
    layout: familyOf(view.category).layout,
    groups: productGroups(view.products.items, t, familyOf(view.category).groups).map((group) => [group.id, group.items.map((item) => item.slug)]),
    finishesShown: finishesShown(view.colours).shown.length,
  };
}

describe("every collection record, in Greek and in English", () => {
  it("makes the same page: the layout, sections, facts, sentences, the designer and the product groups", async () => {
    const slugs = (await listSlugs("collection")).filter((slug) => !slug.startsWith("brand-"));
    expect(slugs).toEqual(expect.arrayContaining(["treemme-aurelia", "effe-yoku", "tubes-terre", "decor-walther-brownie", "decor-walther-stone", "decor-walther-crystal", "florim-glam-luxe", "mutina-din"]));
    for (const slug of slugs) {
      const [el, en] = await Promise.all([getCollection("el", slug), getCollection("en", slug)]);
      if (el === null || en === null) throw new Error(`no record ${slug} in both languages`);
      expect(shape(en, "en"), slug).toEqual(shape(el, "el"));
    }
  });
});
