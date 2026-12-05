// A collected product the editor leaves out of the record whole (Fima Slide's F5081/5N, by the owner's word of
// 2026-12-05): products.leaveOut names it, by its printed code or its name, with a note that goes to the collection's
// unknown, and the digest writes no record, no picture and nothing else of it; collected.json keeps it as printed
// (scripts/lib/digest/left-out-products.ts). A name no collected product has, the same product named twice, every
// product left out, an empty note, and a left-out product that the sidecar or anything the record shows still names are
// refused. Every value here is invented.
import { describe, expect, it } from "vitest";
import { digestCollection } from "../../../scripts/lib/digest/digest.ts";
import { edited, FAMILY_BRAND_SIDECAR, FAMILY_COLLECTED, FAMILY_SIDECAR, input } from "./fixtures.ts";

const FOLDER = "scraping/TAP-TEST/RIVO";
const family = (collected: unknown, site: unknown) => digestCollection(input(collected, site, FAMILY_BRAND_SIDECAR, FOLDER));

type Loose = Record<string, unknown>;
const productsOf = (copy: unknown): Loose => (copy as { products: Loose }).products;
const collectedProducts = (copy: unknown): Loose[] => (copy as { products: Loose[] }).products;

/** A third product, printed on the maker's page with its own picture, that the editor takes off the record. */
const WITH_THIRD = edited(FAMILY_COLLECTED, (copy) => {
  collectedProducts(copy).push({
    name: "Rivo wall mixer",
    code: "RV 900",
    pageUrl: "https://www.example.org/rivo/rv900",
    type: "Basin mixer",
    description: "Single-lever basin mixer.",
    specs: [],
    finishes: [{ name: "Chrome", code: "RV 900 CR" }],
    images: [{ file: "images/rv900.jpg", url: null, pageUrl: null, kind: "product", caption: null, width: 1500, height: 1500 }],
    documents: [],
  });
});

const NOTE = "Left out 2026-12-05, by the owner («this doesnt belong to rivo, remove it.»): RV 900 is printed in no document.";

const leavingOut = (entries: readonly Loose[], site: unknown = FAMILY_SIDECAR) =>
  edited(site, (copy) => {
    productsOf(copy).leaveOut = entries;
  });

const LEFT = leavingOut([{ product: "RV 900", note: NOTE }]);

/** The digest's output with the collection's unknown less the note: what must not name the product. */
const withoutNote = (digest: ReturnType<typeof family>) => ({ ...digest, collection: { ...digest.collection, unknown: digest.collection.unknown?.filter((line) => line !== NOTE) } });

describe("a collected product the sidecar leaves out", () => {
  it("is dropped whole: no record, no picture, nothing of it in what the digest writes, its note in the collection's unknown", () => {
    const left = family(WITH_THIRD, LEFT);
    expect(left.products.map((product) => product.slug)).toEqual(["tap-test-rivo-rv-100", "tap-test-rivo-rivo-spout"]);
    expect(left.pictures.map((picture) => picture.to)).not.toContain("/media/tap-test/tap-test-rivo-rv-900/rv900.webp");
    expect(left.collection.unknown).toContain(NOTE);
    expect(JSON.stringify(withoutNote(left))).not.toMatch(/RV 900|rv-900|rv900|Rivo wall mixer/u);
  });

  it("leaves every other record as the digest makes it from the collected file without the product, but the note", () => {
    const left = family(WITH_THIRD, LEFT);
    const plain = family(FAMILY_COLLECTED, FAMILY_SIDECAR);
    expect(left.products).toEqual(plain.products);
    expect(left.pictures).toEqual(plain.pictures);
    expect(left.brand).toEqual(plain.brand);
    expect(withoutNote(left).collection).toEqual(plain.collection);
  });

  it("leaves only by this key: without it, every collected product is a record with its picture", () => {
    const all = family(WITH_THIRD, FAMILY_SIDECAR);
    expect(all.products.map((product) => product.slug)).toEqual(["tap-test-rivo-rv-100", "tap-test-rivo-rivo-spout", "tap-test-rivo-rv-900"]);
    expect(all.pictures.map((picture) => picture.to)).toContain("/media/tap-test/tap-test-rivo-rv-900/rv900.webp");
    expect(all.collection.unknown ?? []).not.toContain(NOTE);
  });

  it("is found by its name as well as by its code, and one that prints no code by its name", () => {
    const byName = family(WITH_THIRD, leavingOut([{ product: "Rivo wall mixer", note: NOTE }]));
    expect(byName).toEqual(family(WITH_THIRD, LEFT));
    const spout = family(WITH_THIRD, leavingOut([{ product: "Rivo spout", note: NOTE }]));
    expect(spout.products.map((product) => product.slug)).toEqual(["tap-test-rivo-rv-100", "tap-test-rivo-rv-900"]);
  });

  it.each([
    ["a name no collected product has", leavingOut([{ product: "RV 901", note: NOTE }]), /site\.json: products\.leaveOut\[0\]\.product: no collected product of this record has the code or name "RV 901"/u],
    [
      "the same product named twice, by its code and by its name",
      leavingOut([
        { product: "RV 900", note: NOTE },
        { product: "Rivo wall mixer", note: NOTE },
      ]),
      /site\.json: products\.leaveOut\[1\]\.product: "Rivo wall mixer" names the product products\.leaveOut\[0\] leaves out/u,
    ],
    [
      "every product left out",
      leavingOut([
        { product: "RV 100", note: NOTE },
        { product: "Rivo spout", note: NOTE },
        { product: "RV 900", note: NOTE },
      ]),
      /site\.json: products\.leaveOut: every collected product of this record would be left out; a record keeps one at least/u,
    ],
    ["an empty note", leavingOut([{ product: "RV 900", note: " " }]), /site\.json: products\.leaveOut\[0\]\.note: must not be empty/u],
  ])("refuses %s", (_name, site, message) => {
    expect(() => family(WITH_THIRD, site)).toThrow(message);
  });

  /** The sidecar of LEFT with one more change. */
  const also = (change: (copy: Loose) => void) => edited(LEFT, (copy) => change(copy as Loose));
  const products = (copy: Loose): Loose => copy.products as Loose;

  it.each([
    ["its own entry", also((copy) => Object.assign(products(copy), { items: { "RV 900": { unknown: ["Seen once."] } } })), /products\.items\["RV 900"\]: names "RV 900", a product products\.leaveOut\[0\] leaves out/u],
    [
      "a shown product's related list",
      also((copy) => Object.assign(products(copy), { items: { "RV 100": { related: [{ product: "RV 900", proof: "Its page lists it." }] } } })),
      /products\.items\["RV 100"\]\.related\[0\]\.product: names "RV 900", a product products\.leaveOut\[0\] leaves out/u,
    ],
    [
      "a shown product's caption",
      also((copy) =>
        Object.assign(products(copy), { items: { "RV 100": { captions: { "images/rv100.jpg": { shows: [{ role: { el: "Μπαταρία", en: "Basin mixer" }, product: "Rivo wall mixer" }], proof: "Its file name." } } } } }),
      ),
      /products\.items\["RV 100"\]\.captions\["images\/rv100\.jpg"\]\.shows\[0\]\.product: names "Rivo wall mixer", a product products\.leaveOut\[0\] leaves out/u,
    ],
    [
      "a finish group's withheld finish",
      also((copy) => Object.assign(products(copy), { finishGroups: { headings: {}, withheld: [{ product: "RV 900", heading: "Body", finish: "Chrome", note: "A conflict." }] } })),
      /products\.finishGroups\.withheld\[0\]\.product: names "RV 900"/u,
    ],
    [
      "a product table's entry",
      also((copy) =>
        Object.assign(products(copy), {
          technical: { source: { el: "Φύλλο", en: "Sheet" }, columns: [{ heading: "Value", value: "value" }], leaveOut: [{ label: "Flow", note: "Not shown.", products: ["RV 100", "RV 900"] }] },
        }),
      ),
      /products\.technical\.leaveOut\[0\]\.products\[1\]: names "RV 900"/u,
    ],
    ["the caption of a collection picture", also((copy) => Object.assign((copy.media as Loose).hero as Loose, { shows: { name: "RV 900", proof: "Its caption." } })), /media\.hero\.shows\.name: names "RV 900"/u],
    [
      "the caption of a portrait",
      also((copy) =>
        Object.assign(copy.media as Loose, {
          portraits: [
            { file: "images/rivo-scene.jpg", alt: { el: "Μπαταρία Rivo", en: "Rivo mixer" } },
            { file: "images/rivo-scene.jpg", alt: { el: "Μπαταρία Rivo", en: "Rivo mixer" }, shows: { name: "RV 900", proof: "Its caption." } },
          ],
        }),
      ),
      /media\.portraits\[1\]\.shows\.name: names "RV 900"/u,
    ],
    ["a slot that shows its picture", also((copy) => Object.assign((copy.media as Loose).hero as Loose, { file: "images/rv900.jpg" })), /media\.hero\.file: names "images\/rv900\.jpg", a picture of the product products\.leaveOut\[0\] leaves out/u],
  ])("refuses a left-out product the sidecar still names: %s", (_name, site, message) => {
    expect(() => family(WITH_THIRD, site)).toThrow(message);
  });

  /** The mixer prints a part sold separately, a summary or a note that names the left-out product. */
  const mixerSays = (change: (mixer: Loose) => void) => edited(WITH_THIRD, (copy) => change(collectedProducts(copy)[0] as Loose));
  const glossed = (site: unknown, entries: Loose) => edited(site, (copy) => Object.assign((copy as { glossary: Loose }).glossary, entries));

  it.each([
    [
      "a part a shown product sells separately",
      mixerSays((mixer) => Object.assign(mixer, { separate: [{ text: "Built-in part: RV 900", sourceUrl: "https://www.example.org/rivo/rv100" }] })),
      glossed(
        edited(LEFT, (copy) => Object.assign(productsOf(copy), { separate: true })),
        { "Built-in part: RV 900": "Εντοιχιζόμενο τμήμα: RV 900" },
      ),
      /products\.leaveOut\[0\]\.product: "RV 900" is left out, but the record tap-test-rivo-rv-100 still names it \(scope\.separate\[0\]\.el\)/u,
    ],
    [
      "a shown product's summary",
      mixerSays((mixer) => Object.assign(mixer, { description: "Single-lever basin mixer, as RV 900." })),
      glossed(LEFT, { "Single-lever basin mixer, as RV 900.": "Μπαταρία νιπτήρα μονής λαβής, όπως η RV 900." }),
      /products\.leaveOut\[0\]\.product: "RV 900" is left out, but the record tap-test-rivo-rv-100 still names it \(summary\.el\)/u,
    ],
    [
      "a sentence of the collection's unknown",
      WITH_THIRD,
      edited(LEFT, (copy) => Object.assign(copy as Loose, { unknown: ["RV 900 is printed in no document."] })),
      /products\.leaveOut\[0\]\.product: "RV 900" is left out, but the record tap-test-rivo still names it \(unknown\[0\]\)/u,
    ],
  ])("refuses a left-out product that what the record shows still names: %s", (_name, collected, site, message) => {
    expect(() => family(collected, site)).toThrow(message);
  });
});
