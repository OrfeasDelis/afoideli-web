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

  it("takes its picture in a product whose finishes stand in printed groups (products.finishGroups)", () => {
    const grouped = edited(WITH_HANDLE, (copy) => {
      firstProduct(copy).finishGroups = [
        { heading: "Finishes", finishes: ["Chrome"] },
        { heading: "Handles", finishes: ["Walnut handle"] },
      ];
    });
    const site = edited(tying([{ finish: "Walnut handle", image: "images/handle-walnut.jpg", proof: PROOF }]), (copy) => {
      productsOf(copy).finishGroups = { headings: { Finishes: { id: "body", el: "Φινιρίσματα" }, Handles: { id: "handle", el: "Λαβές" } } };
    });
    const finishes = family(grouped, site).products[0]?.finishes ?? [];
    expect(finishes.map((finish) => [finish.id, finish.swatch])).toEqual([
      ["body-chrome", "/media/tap-test/rivo/swatch-chrome.webp"],
      ["handle-walnut-handle", "/media/tap-test/rivo/handle-walnut.webp"],
    ]);
  });

  it("refuses a finish named with white space at its ends, naming the printed one", () => {
    const spaced = edited(WITH_HANDLE, (copy) => {
      (firstProduct(copy).finishes as Loose[])[1] = { name: "Walnut handle ", code: "RH 10 LS" };
    });
    expect(() => family(spaced, tying([{ finish: "Walnut handle ", image: "images/handle-walnut.jpg", proof: PROOF }]))).toThrow(
      /site\.json: products\.finishSwatches\[0\]\.finish: "Walnut handle " has white space at its ends/u,
    );
    expect(() => family(spaced, tying([{ finish: "Walnut handle", image: "images/handle-walnut.jpg", proof: PROOF }]))).toThrow(
      /site\.json: products\.finishSwatches\[0\]\.finish: "Walnut handle" is a finish of no product \(one prints "Walnut handle ", with other white space\)/u,
    );
  });

  it("refuses any entry while the collection's own options are withheld: a withheld option could take another picture", () => {
    const withheld = edited(tying([{ finish: "Chrome", image: "images/handle-walnut.jpg", proof: PROOF }]), (copy) => {
      (copy as Loose).withheldLists = { finishes: "The finish list is printed two ways." };
      (copy as Loose).optionImages = [];
    });
    expect(() => family(WITH_HANDLE, withheld)).toThrow(/site\.json: products\.finishSwatches: the collection's finishes are withheld \(withheldLists\.finishes\)/u);
  });

  it("names the pictures, not the collection's, when two would be written under one name", () => {
    const clash = edited(WITH_HANDLE, (copy) => {
      const collection = collectionOf(copy);
      collection.images = [...(collection.images as unknown[]), { ...HANDLE, file: "images/handle_walnut.jpg" }];
      firstProduct(copy).finishes = [...(firstProduct(copy).finishes as unknown[]), { name: "Oak handle", code: "RH 10 RO" }];
    });
    const both = tying([
      { finish: "Walnut handle", image: "images/handle-walnut.jpg", proof: PROOF },
      { finish: "Oak handle", image: "images/handle_walnut.jpg", proof: PROOF },
    ]);
    expect(() => family(clash, both)).toThrow(/collected\.json: images: images\/handle-walnut\.jpg and images\/handle_walnut\.jpg would both be written to \/media\/tap-test\/rivo\/handle-walnut\.webp/u);
  });
});

describe("a product whose code or name is a property every object inherits", () => {
  it("is digested as any other («constructor»)", () => {
    const odd = edited(FAMILY_COLLECTED, (copy) => {
      firstProduct(copy).code = "constructor";
      firstProduct(copy).features = ["Low lead"];
    });
    const site = edited(FAMILY_SIDECAR, (copy) => {
      productsOf(copy).features = true;
      Object.assign((copy as { glossary: Loose }).glossary, { "Low lead": "Χαμηλή περιεκτικότητα σε μόλυβδο" });
    });
    expect(family(odd, site).products[0]?.slug).toBe("tap-test-rivo-constructor");
  });
});
