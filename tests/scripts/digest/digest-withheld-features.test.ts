// A printed feature the record does not show while the maker's sources disagree about it (a spout's length printed
// one way in a price list and another in a magazine): products.items[].withheldFeatures names it, as printed, with the
// conflict, which goes to the product's unknown (scripts/lib/digest/product-extras.ts). A feature not printed, a
// feature named twice, or a withheld feature where the sidecar shows no features is refused. Every value here is
// invented.
import { describe, expect, it } from "vitest";
import { digestCollection } from "../../../scripts/lib/digest/digest.ts";
import { edited, FAMILY_BRAND_SIDECAR, FAMILY_COLLECTED, FAMILY_SIDECAR, input, NBSP } from "./fixtures.ts";

const FOLDER = "scraping/TAP-TEST/RIVO";
const family = (collected: unknown, site: unknown) => digestCollection(input(collected, site, FAMILY_BRAND_SIDECAR, FOLDER));

type Loose = Record<string, unknown>;
const firstProduct = (copy: unknown): Loose => (copy as { products: Loose[] }).products[0] as Loose;
const productsOf = (copy: unknown): Loose => (copy as { products: Loose }).products;

/** The mixer prints two features; a magazine prints its spout 150 mm, where the price list prints 160 mm. */
const WITH_FEATURES = edited(FAMILY_COLLECTED, (copy) => {
  firstProduct(copy).features = ["Low lead", "spout 160 mm"];
});

const SHOWS_FEATURES = edited(FAMILY_SIDECAR, (copy) => {
  productsOf(copy).features = true;
  Object.assign((copy as { glossary: Loose }).glossary, { "Low lead": "Χαμηλή περιεκτικότητα σε μόλυβδο", "spout 160 mm": "στόμιο 160 mm" });
});

const NOTE = "The price list prints the spout 160 mm, the magazine 150 mm: neither is shown until the maker settles it.";

const withholding = (entries: readonly Loose[], site: unknown = SHOWS_FEATURES) =>
  edited(site, (copy) => {
    productsOf(copy).items = { "RV 100": { withheldFeatures: entries } };
  });

describe("a printed feature withheld while the maker's sources disagree", () => {
  it("is kept off the product's features, and its note goes to the product's unknown", () => {
    const mixer = family(WITH_FEATURES, withholding([{ feature: "spout 160 mm", note: NOTE }])).products[0];
    expect(mixer?.features).toEqual([{ el: "Χαμηλή περιεκτικότητα σε μόλυβδο", en: "Low lead" }]);
    expect(mixer?.unknown).toContain(NOTE);
  });

  it("leaves a product whose every feature is withheld with no features", () => {
    const both = withholding([
      { feature: "spout 160 mm", note: NOTE },
      { feature: "Low lead", note: "A second conflict." },
    ]);
    const mixer = family(WITH_FEATURES, both).products[0];
    expect(mixer?.features).toBeUndefined();
    expect(mixer?.unknown).toEqual(expect.arrayContaining([NOTE, "A second conflict."]));
  });

  it("changes nothing where the sidecar withholds nothing", () => {
    const mixer = family(WITH_FEATURES, SHOWS_FEATURES).products[0];
    expect(mixer?.features).toEqual([
      { el: "Χαμηλή περιεκτικότητα σε μόλυβδο", en: "Low lead" },
      { el: `στόμιο 160${NBSP}mm`, en: `spout 160${NBSP}mm` },
    ]);
    expect(mixer?.unknown ?? []).not.toContain(NOTE);
  });

  it.each([
    [
      "a feature the product does not print",
      withholding([{ feature: "spout 150 mm", note: NOTE }]),
      /site\.json: products\.items\["RV 100"\]\.withheldFeatures\[0\]\.feature: "spout 150 mm" is not a printed feature of this product \(Low lead, spout 160 mm\)/u,
    ],
    [
      "a feature named twice",
      withholding([
        { feature: "spout 160 mm", note: NOTE },
        { feature: "spout 160 mm", note: NOTE },
      ]),
      /site\.json: products\.items\["RV 100"\]\.withheldFeatures\[1\]\.feature: "spout 160 mm" is withheld twice/u,
    ],
    [
      "a withheld feature where the sidecar shows no features",
      withholding(
        [{ feature: "spout 160 mm", note: NOTE }],
        edited(SHOWS_FEATURES, (copy) => {
          delete productsOf(copy).features;
          (copy as Loose).leftOut = { "products[].features": "The page's attributes, not shown." };
        }),
      ),
      /site\.json: products\.items\["RV 100"\]\.withheldFeatures: a feature is withheld only where products\.features shows the features/u,
    ],
  ])("refuses %s", (_name, site, message) => {
    expect(() => family(WITH_FEATURES, site)).toThrow(message);
  });
});
