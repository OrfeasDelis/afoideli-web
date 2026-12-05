// components/templates/product/model.ts and a product's articles sold separately (ProductView.separateOptions: a handle
// or a rosette the product takes): their option groups, the lists the sheet draws after the finishes, by the record's
// group in the order the groups first appear, each article in the record's order with its material image, its name and
// its code; and the options block, which a product that has articles and no finish of its own still shows. Every value
// is a test value.
import { describe, expect, it } from "vitest";
import { separateGroups, sheetPlan } from "@/components/templates/product/model";
import { siteTranslator } from "@/components/pages/messages";
import { option, product } from "./product-fixtures";

const t = siteTranslator("el", "site.product");
const chip = (id: string) => ({ src: `/media/test/${id}.webp`, width: 96, height: 96, alt: "" });

describe("the articles' groups", () => {
  it("are the record's groups, in the order they first appear, each article in the record's order with its picture, name and code", () => {
    const view = product({
      separateOptions: [
        option("h1", { name: "Λαβή α", note: "H-1", group: "Λαβή δοκιμής" }),
        option("r1", { name: "Ροζέτα α", status: "unknown", group: "Ροζέτα δοκιμής" }),
        option("h2", { name: "Λαβή β", note: "H-2", status: "unavailable", group: "Λαβή δοκιμής" }),
        option("h3", { name: "Λαβή γ", swatch: null, group: "Λαβή δοκιμής" }),
      ],
    });
    expect(separateGroups(view)).toEqual([
      {
        legend: "Λαβή δοκιμής",
        options: [
          { value: "h1", name: "Λαβή α", swatch: chip("h1"), status: "documented", note: "H-1" },
          { value: "h2", name: "Λαβή β", swatch: chip("h2"), status: "unavailable", note: "H-2" },
          { value: "h3", name: "Λαβή γ", swatch: null, status: "documented" },
        ],
      },
      { legend: "Ροζέτα δοκιμής", options: [{ value: "r1", name: "Ροζέτα α", swatch: chip("r1"), status: "unknown" }] },
    ]);
  });

  it("are none for a product that takes no article sold separately", () => {
    expect(separateGroups(product({}))).toEqual([]);
    expect(separateGroups(product({ separateOptions: [] }))).toEqual([]);
  });
});

describe("the options block", () => {
  it("shows for a product whose only options are articles sold separately, and not for one with no option at all", () => {
    expect(sheetPlan(product({ separateOptions: [option("h1", { group: "Λαβή δοκιμής" })] }), t).panel).toEqual(["facts", "action", "options"]);
    expect(sheetPlan(product({}), t).panel).toEqual(["facts", "action"]);
  });
});
