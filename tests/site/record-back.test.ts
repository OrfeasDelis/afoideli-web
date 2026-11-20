// Where a record page's back link leads while the brand and collection templates (SITE_PLAN.md step 6) do not exist:
// the prototype's category page for the record's brand, in the page's language, so the link never leads to Not found. A
// brand the prototype has no category for gets none, and the page keeps its own fallback (the view's link, or «not yet»).
import { describe, expect, it } from "vitest";
import { categoryHref, categoryLabel } from "@/components/prototype/nav";
import { recordBack } from "@/components/prototype/record-back";

describe("recordBack", () => {
  it("leads a Zucchetti page to the taps category, and a Ceramica Cielo page to sanitary ware", () => {
    expect(recordBack("zucchetti", "el")).toEqual({ href: categoryHref("taps", "el"), label: categoryLabel("taps", "el") });
    expect(recordBack("ceramica-cielo", "el")).toEqual({ href: categoryHref("sanitary", "el"), label: categoryLabel("sanitary", "el") });
    expect(recordBack("zucchetti", "el")).toEqual({ href: "/categories/taps", label: "Μπαταρίες" });
    expect(recordBack("fantini", "el")).toEqual({ href: categoryHref("taps", "el"), label: categoryLabel("taps", "el") });
  });

  it("leads an English page to the English category page, named in English (round 17)", () => {
    expect(recordBack("zucchetti", "en")).toEqual({ href: "/en/categories/taps", label: "Taps" });
    expect(recordBack("scavolini", "en")).toEqual({ href: "/en/categories/kitchens", label: categoryLabel("kitchens", "en") });
  });

  it("names no category for any other brand, nor for a name of Object.prototype", () => {
    expect(recordBack("brand-a", "el")).toBeNull();
    expect(recordBack("", "en")).toBeNull();
    expect(recordBack("constructor", "el")).toBeNull();
  });
});
