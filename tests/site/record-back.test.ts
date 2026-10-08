// Where a record page's back link leads while the brand and collection templates (SITE_PLAN.md step 6) do not exist:
// the prototype's category page for the record's brand, so the link never leads to Not found. A brand the prototype has
// no category for gets none, and the page keeps the view's own link.
import { describe, expect, it } from "vitest";
import { categoryHref, categoryLabel, HREF } from "@/components/prototype/nav";
import { recordBack } from "@/components/prototype/record-back";

describe("recordBack", () => {
  it("leads a Zucchetti page to the taps category, and a Ceramica Cielo page to sanitary ware", () => {
    expect(recordBack("zucchetti")).toEqual({ href: categoryHref("taps"), label: categoryLabel("taps") });
    expect(recordBack("ceramica-cielo")).toEqual({ href: categoryHref("sanitary"), label: categoryLabel("sanitary") });
    expect(recordBack("zucchetti")?.href).toBe("/categories/taps");
    expect(recordBack("fantini")).toEqual({ href: categoryHref("taps"), label: categoryLabel("taps") });
  });

  it("leads any other brand to the prototype's «not yet» page, so the link never leads to Not found", () => {
    expect(recordBack("brand-a")).toEqual({ href: HREF.soon, label: "Προϊόντα" });
    expect(recordBack("")).toEqual({ href: HREF.soon, label: "Προϊόντα" });
  });
});
