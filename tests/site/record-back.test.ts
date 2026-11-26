// components/pages/record-back.ts: where a record page's trail leads back through. It is the category page of the category
// its record names, read from the record and the taxonomy, never from a list in code, in the page's language; a record that
// names none, or a category the taxonomy lacks, has none, and the page keeps its own way back.
import { describe, expect, it } from "vitest";
import { categoryHref, categoryLabel } from "@/components/pages/nav";
import { recordBack } from "@/components/pages/record-back";

describe("recordBack", () => {
  it("leads a record of a category to that category's page, named as the taxonomy names it", () => {
    expect(recordBack("taps", "el")).toEqual({ href: categoryHref("taps", "el"), label: categoryLabel("taps", "el") });
    expect(recordBack("taps", "el")).toEqual({ href: "/categories/taps", label: "Μπαταρίες" });
    expect(recordBack("accessories", "el")).toEqual({ href: "/categories/accessories", label: "Αξεσουάρ" });
  });

  it("leads an English page to the English category page, named in English (round 17)", () => {
    expect(recordBack("taps", "en")).toEqual({ href: "/en/categories/taps", label: "Taps" });
    expect(recordBack("kitchens", "en")).toEqual({ href: "/en/categories/kitchens", label: categoryLabel("kitchens", "en") });
  });

  it("names none for a record with no category, a category the taxonomy lacks, or a name of Object.prototype", () => {
    expect(recordBack(null, "el")).toBeNull();
    expect(recordBack(undefined, "en")).toBeNull();
    expect(recordBack("zucchetti", "el")).toBeNull();
    expect(recordBack("constructor", "el")).toBeNull();
  });
});
