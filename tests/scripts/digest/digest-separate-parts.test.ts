// What a product's source says is sold separately or required (a different handle ordered as its own article, a
// built-in part with its code): collected.json's products[].separate, each printed text with its source, shown where
// the sidecar's products.separate asks, as the record's scope.separate in Greek through the glossary, each once, but
// one whose words its summary already shows (scripts/lib/digest/product-extras.ts). A sidecar that asks for it where no
// product prints any is refused, as is an entry that cites a document page the product does not cite. Every value here
// is invented.
import { describe, expect, it } from "vitest";
import { digestCollection } from "../../../scripts/lib/digest/digest.ts";
import { edited, FAMILY_BRAND_SIDECAR, FAMILY_COLLECTED, FAMILY_SIDECAR, input } from "./fixtures.ts";

const FOLDER = "scraping/TAP-TEST/RIVO";
const family = (collected: unknown, site: unknown) => digestCollection(input(collected, site, FAMILY_BRAND_SIDECAR, FOLDER));

type Loose = Record<string, unknown>;
const firstProduct = (copy: unknown): Loose => (copy as { products: Loose[] }).products[0] as Loose;
const productsOf = (copy: unknown): Loose => (copy as { products: Loose }).products;

const TIE = "For a different handle order article RH 10 separately";
const WALNUT = "Walnut handle: RH 10 LS";
const BODY = "Built-in part: RB 20";

/** The mixer's page prints the tie sentence, one handle's material and the built-in part it needs. */
const WITH_PARTS = edited(FAMILY_COLLECTED, (copy) => {
  firstProduct(copy).separate = [
    { text: TIE, sourceUrl: "https://www.example.org/rivo/rv100" },
    { text: WALNUT, sourceUrl: "https://www.example.org/rivo/rv100" },
    { text: BODY, sourceUrl: "https://www.example.org/rivo/rv100" },
    { text: WALNUT, sourceUrl: "https://www.example.org/rivo/rv100" },
  ];
});

const SHOWS_PARTS = edited(FAMILY_SIDECAR, (copy) => {
  productsOf(copy).separate = true;
  Object.assign((copy as { glossary: Loose }).glossary, {
    [TIE]: "Για άλλη λαβή παραγγέλνεται χωριστά ο κωδικός RH 10",
    [WALNUT]: "Λαβή από ξύλο καρυδιάς: RH 10 LS",
    [BODY]: "Εντοιχιζόμενο τμήμα: RB 20",
  });
});

describe("the parts a product's source says are sold separately or required", () => {
  it("are its scope's separate list, each once, in the glossary's Greek, in the printed order", () => {
    const mixer = family(WITH_PARTS, SHOWS_PARTS).products[0];
    expect(mixer?.scope).toEqual({
      included: [],
      separate: [
        { el: "Για άλλη λαβή παραγγέλνεται χωριστά ο κωδικός RH 10", en: TIE },
        { el: "Λαβή από ξύλο καρυδιάς: RH 10 LS", en: WALNUT },
        { el: "Εντοιχιζόμενο τμήμα: RB 20", en: BODY },
      ],
      shown: [],
    });
    expect(family(WITH_PARTS, SHOWS_PARTS).products[1]?.scope).toBeUndefined();
  });

  it("leave out one whose words the summary already shows", () => {
    const summarised = edited(SHOWS_PARTS, (copy) => {
      productsOf(copy).items = { "RV 100": { summary: { el: "Για άλλη λαβή παραγγέλνεται χωριστά ο κωδικός RH 10.", en: `${TIE}.` } } };
    });
    const withSummary = edited(WITH_PARTS, (copy) => {
      firstProduct(copy).description = `${TIE}.`;
    });
    const separate = family(withSummary, summarised).products[0]?.scope?.separate ?? [];
    expect(separate.map((entry) => entry.en)).toEqual([WALNUT, BODY]);
  });

  it("are left out, with the reason, where the sidecar does not ask for them", () => {
    const leftOut = edited(FAMILY_SIDECAR, (copy) => {
      (copy as Loose).leftOut = { "products[].separate": "Not shown in this test." };
    });
    expect(family(WITH_PARTS, leftOut).products[0]?.scope).toBeUndefined();
    expect(() => family(WITH_PARTS, FAMILY_SIDECAR)).toThrow(/site\.json: leftOut: collected\.json prints products\[\]\.separate, which the record does not show; give the reason in leftOut/u);
  });

  it("refuses the sidecar's word where no product prints a part", () => {
    expect(() => family(FAMILY_COLLECTED, SHOWS_PARTS)).toThrow(/site\.json: products\.separate: no product of collected\.json prints a part sold separately/u);
  });

  it("refuses an entry that cites a document page the product does not cite", () => {
    const cited = edited(WITH_PARTS, (copy) => {
      const mixer = firstProduct(copy);
      mixer.cites = ["rv100-sheet.pdf#page=1"];
      (mixer.separate as Loose[])[2] = { text: BODY, sourceUrl: "rv100-sheet.pdf#page=2" };
    });
    expect(() => family(cited, SHOWS_PARTS)).toThrow(/collected\.json: products\[0\]\.separate\[2\]\.sourceUrl: "rv100-sheet\.pdf#page=2" is shown and is not among the product's cites/u);
  });
});
