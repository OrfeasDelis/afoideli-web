// The picture of a product's finish that is no option of the collection (Fima's handles and rosettes, ordered
// separately for its mixers and accessories, each shown by its own page's picture): products.finishSwatches ties the
// finish, by its printed name, to a picture collected.json lists, with the proof. Every product finish of that name
// takes it as its swatch, and the picture is written once, in the collection's folder (scripts/lib/digest/
// finish-swatches.ts). A finish no product prints, a finish the collection lists (it takes optionImages), a picture
// collected.json does not list, or a finish named twice is refused. Every value here is invented.
import { describe, expect, it } from "vitest";
import { digestCollection } from "../../../scripts/lib/digest/digest.ts";
import { edited, FAMILY_BRAND_SIDECAR, FAMILY_COLLECTED, FAMILY_SIDECAR, input } from "./fixtures.ts";

const FOLDER = "scraping/TAP-TEST/RIVO";
const family = (collected: unknown, site: unknown) => digestCollection(input(collected, site, FAMILY_BRAND_SIDECAR, FOLDER));

type Loose = Record<string, unknown>;
const collectionOf = (copy: unknown): Loose => (copy as { collection: Loose }).collection;
const firstProduct = (copy: unknown): Loose => (copy as { products: Loose[] }).products[0] as Loose;
const productsOf = (copy: unknown): Loose => (copy as { products: Loose }).products;

const HANDLE = { file: "images/handle-walnut.jpg", url: null, pageUrl: null, sourceUrl: "https://www.example.org/rivo/rh10ls", kind: "option", caption: null, width: 800, height: 800 };

/** The mixer comes in chrome, a collection option, and with a walnut handle, which the collection does not list. */
const WITH_HANDLE = edited(FAMILY_COLLECTED, (copy) => {
  const collection = collectionOf(copy);
  collection.images = [...(collection.images as unknown[]), HANDLE];
  firstProduct(copy).finishes = [
    { name: "Chrome", code: "RV 100 CR" },
    { name: "Walnut handle", code: "RH 10 LS" },
  ];
});

const PROOF = "The handle's own page (https://www.example.org/rivo/rh10ls) names this picture as its own.";
const tying = (entries: readonly Loose[]) =>
  edited(FAMILY_SIDECAR, (copy) => {
    productsOf(copy).finishSwatches = entries;
  });

describe("the picture of a product's finish that is no option of the collection", () => {
  it("is the swatch of every product finish of that name, and is written once, in the collection's folder", () => {
    const digest = family(WITH_HANDLE, tying([{ finish: "Walnut handle", image: "images/handle-walnut.jpg", proof: PROOF }]));
    const finishes = digest.products[0]?.finishes ?? [];
    expect(finishes.find((finish) => finish.id === "walnut-handle")?.swatch).toBe("/media/tap-test/rivo/handle-walnut.webp");
    expect(finishes.find((finish) => finish.id === "chrome")?.swatch).toBe("/media/tap-test/rivo/swatch-chrome.webp");
    expect(digest.pictures.filter((picture) => picture.from === "images/handle-walnut.jpg")).toEqual([
      { from: "images/handle-walnut.jpg", to: "/media/tap-test/rivo/handle-walnut.webp", width: 800, height: 800, sourceWidth: 800, sourceHeight: 800 },
    ]);
  });

  it("leaves every finish as before where the sidecar ties none", () => {
    const finishes = family(WITH_HANDLE, FAMILY_SIDECAR).products[0]?.finishes ?? [];
    expect(finishes.find((finish) => finish.id === "walnut-handle")?.swatch).toBeNull();
  });

  it.each([
    ["a finish no product prints", [{ finish: "Oak handle", image: "images/handle-walnut.jpg", proof: PROOF }], /site\.json: products\.finishSwatches\[0\]\.finish: "Oak handle" is a finish of no product/u],
    [
      "a finish the collection lists as an option",
      [{ finish: "Chrome", image: "images/handle-walnut.jpg", proof: PROOF }],
      /site\.json: products\.finishSwatches\[0\]\.finish: "Chrome" is an option of the collection: prove its picture in optionImages/u,
    ],
    [
      "a picture collected.json does not list",
      [{ finish: "Walnut handle", image: "images/handle-oak.jpg", proof: PROOF }],
      /site\.json: products\.finishSwatches\[0\]\.image: "images\/handle-oak\.jpg" is not an image of collected\.json/u,
    ],
    [
      "a finish named twice",
      [
        { finish: "Walnut handle", image: "images/handle-walnut.jpg", proof: PROOF },
        { finish: "Walnut handle", image: "images/handle-walnut.jpg", proof: PROOF },
      ],
      /site\.json: products\.finishSwatches\[1\]\.finish: "Walnut handle" is named twice/u,
    ],
  ])("refuses %s", (_name, entries, message) => {
    expect(() => family(WITH_HANDLE, tying(entries))).toThrow(message);
  });
});
