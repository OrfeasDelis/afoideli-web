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
    ["a note of a zero-width space", leavingOut([{ product: "RV 900", note: "\u200b" }]), /site\.json: products\.leaveOut\[0\]\.note: holds no letter or digit: a note says why the product is left out/u],
    ["a note of a hyphen", leavingOut([{ product: "RV 900", note: "-" }]), /site\.json: products\.leaveOut\[0\]\.note: holds no letter or digit: a note says why the product is left out/u],
  ])("refuses %s", (_name, site, message) => {
    expect(() => family(WITH_THIRD, site)).toThrow(message);
  });

  /** The sidecar of LEFT with one more change. */
  const also = (change: (copy: Loose) => void) => edited(LEFT, (copy) => change(copy as Loose));
  const products = (copy: Loose): Loose => copy.products as Loose;

  it.each([
    ["its own entry", also((copy) => Object.assign(products(copy), { items: { "RV 900": { unknown: ["Seen once."] } } })), /products\.items\["RV 900"\]: names "RV 900", the code of a product products\.leaveOut\[0\] leaves out/u],
    [
      "a shown product's related list",
      also((copy) => Object.assign(products(copy), { items: { "RV 100": { related: [{ product: "RV 900", proof: "Its page lists it." }] } } })),
      /products\.items\["RV 100"\]\.related\[0\]\.product: names "RV 900", the code of a product products\.leaveOut\[0\] leaves out/u,
    ],
    [
      "a shown product's caption",
      also((copy) =>
        Object.assign(products(copy), { items: { "RV 100": { captions: { "images/rv100.jpg": { shows: [{ role: { el: "Μπαταρία", en: "Basin mixer" }, product: "Rivo wall mixer" }], proof: "Its file name." } } } } }),
      ),
      /products\.items\["RV 100"\]\.captions\["images\/rv100\.jpg"\]\.shows\[0\]\.product: names "Rivo wall mixer", the name of a product products\.leaveOut\[0\] leaves out/u,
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

// The code review of round 6 (review 5): a key that names two products, and false refusals of honest sidecars.
describe("a left-out product among products whose codes or names are alike", () => {
  /** A product printed on the maker's page, coded and named as given, with or without a picture of its own. */
  const product = (name: string, code: string | null, picture: string | null): Loose => ({
    name,
    code,
    pageUrl: `https://www.example.org/rivo/${encodeURIComponent(code ?? name)}`,
    type: "Basin mixer",
    description: "Single-lever basin mixer.",
    specs: [],
    finishes: code === null ? [] : [{ name: "Chrome", code: `${code} CR` }],
    images: picture === null ? [] : [{ file: picture, url: null, pageUrl: null, kind: "product", caption: null, width: 1500, height: 1500 }],
    documents: [],
  });
  const withProducts = (...added: Loose[]) => edited(FAMILY_COLLECTED, (copy) => collectedProducts(copy).push(...added));
  const leaving = (key: string, change?: (site: Loose) => void) => edited(leavingOut([{ product: key, note: NOTE }]), (copy) => change?.(copy as Loose));
  const slugs = (digest: ReturnType<typeof family>) => digest.products.map((record) => record.slug);

  it.each([
    [
      "a name two products print",
      withProducts(product("Rivo wall mixer", "RV 900", "images/rv900.jpg"), product("Rivo wall mixer", "RV 901", "images/rv901.jpg")),
      "Rivo wall mixer",
      /products\.leaveOut\[0\]\.product: "Rivo wall mixer" names 2 collected products \(RV 900, RV 901\): name the one to leave out by a code or name that only it prints/u,
    ],
    [
      "a name that is another product's code",
      withProducts(product("RV 900", "RV 990", "images/rv990.jpg"), product("Rivo wall mixer", "RV 900", "images/rv900.jpg")),
      "RV 900",
      /products\.leaveOut\[0\]\.product: "RV 900" names 2 collected products \(RV 990, RV 900\): name the one to leave out by a code or name that only it prints/u,
    ],
    [
      "a name two products print without a code",
      withProducts(product("Rivo spout", null, "images/spout-2.jpg")),
      "Rivo spout",
      /products\.leaveOut\[0\]\.product: "Rivo spout" names 2 collected products \(«Rivo spout», «Rivo spout»\): name the one to leave out by a code or name that only it prints/u,
    ],
  ])("refuses a key that names more than one product: %s", (_name, collected, key, message) => {
    expect(() => family(collected, leaving(key))).toThrow(message);
  });

  it.each([
    ["coded RV 990", "RV 990", /the record keeps \(RV 990\)/u],
    ["with no code", null, /the record keeps \(RV 900\)/u],
  ])("refuses a left-out product whose code a kept product %s prints as its name: a mention of the one could not be told from the other", (_name, code, keeps) => {
    const named = withProducts(product("RV 900", code, "images/rv990.jpg"), product("Rivo wall mixer", "RV 900", "images/rv900.jpg"));
    const run = () => family(named, leaving("Rivo wall mixer"));
    expect(run).toThrow(/products\.leaveOut\[0\]\.product: the code "RV 900" of the product it leaves out is the name of a product the record keeps \(RV [0-9]+\): a mention of the one could not be told from the other/u);
    expect(run).toThrow(keeps);
  });

  it("says so where a kept product without a code prints the key too", () => {
    const named = withProducts(product("Rivo wall mixer", "RV 900", "images/rv900.jpg"), product("Rivo deck", null, "images/deck.jpg"), product("Rivo deck", "RV 902", "images/rv902.jpg"));
    const site = leaving("RV 902", (copy) => Object.assign(copy.products as Loose, { items: { "Rivo deck": { unknown: ["Seen."] } } }));
    expect(() => family(named, site)).toThrow(/products\.items\["Rivo deck"\]: names "Rivo deck", the name of a product products\.leaveOut\[0\] leaves out, and the name of a product the record keeps \(Rivo deck\)/u);
  });

  it("says, where an items key of a kept product names the left-out one, which product it is of", () => {
    const crossed = withProducts(product("RV 900", "RV 990", "images/rv990.jpg"), product("Rivo wall mixer", "RV 900", "images/rv900.jpg"));
    const site = leaving("RV 990", (copy) => Object.assign(copy.products as Loose, { items: { "RV 900": { unknown: ["Seen."] } } }));
    expect(() => family(crossed, site)).toThrow(/products\.items\["RV 900"\]: names "RV 900", the name of a product products\.leaveOut\[0\] leaves out, and the code of a product the record keeps \(RV 900\)/u);
  });

  it.each([
    ["a kept product coded «RV 900 S»", withProducts(product("Rivo wall mixer", "RV 900", "images/rv900.jpg"), product("Rivo wall mixer S", "RV 900 S", "images/rv900s.jpg")), "RV 900", "tap-test-rivo-rv-900-s", null],
    ["a kept product coded «RV 900.1»", withProducts(product("Rivo wall mixer", "RV 900", "images/rv900.jpg"), product("Rivo wall mixer 1", "RV 900.1", "images/rv9001.jpg")), "RV 900", "tap-test-rivo-rv-900-1", null],
    ["a kept product named «Rivo basin with shelf»", withProducts(product("Rivo basin", null, "images/basin.jpg"), product("Rivo basin with shelf", null, "images/basin-shelf.jpg")), "Rivo basin", "tap-test-rivo-rivo-basin-with-shelf", null],
    [
      "a kept product whose address the left-out one's would be (a name «Rivo spoutΕ», a Greek capital the address drops, as Zebis's «SMILE 100Ε»)",
      withProducts(product("Rivo spoutΕ", null, "images/spout-e.jpg")),
      "Rivo spoutΕ",
      "tap-test-rivo-rivo-spout",
      FAMILY_COLLECTED,
    ],
  ])("leaves a product out beside %s, which stays as it was", (_name, collected, key, kept, without) => {
    const left = family(collected, leaving(key));
    // As the digest makes the kept product when nothing is left out (beside «Rivo spoutΕ», the fixture without it: the two
    // would share one address, which is why Zebis gives «SMILE 100Ε» a slug of its own in an items entry).
    const all = family(without ?? collected, FAMILY_SIDECAR);
    expect(slugs(left)).toContain(kept);
    expect(left.products.find((record) => record.slug === kept)).toEqual(all.products.find((record) => record.slug === kept));
  });

  it("leaves out «Teseo 75 Wall-Hung Single-Hole Washbasin» beside «Teseo 75 Wall-Hung Single-Hole Washbasin with Shelf», whose alt text and description print it", () => {
    const basin = "Teseo 75 Wall-Hung Single-Hole Washbasin";
    const shelf = { ...product(`${basin} with Shelf`, null, "images/shelf.jpg"), description: `${basin} with Shelf.` };
    const site = edited(leaving(basin), (copy) => {
      Object.assign((copy as { glossary: Loose }).glossary, { [`${basin} with Shelf.`]: "Νιπτήρας με ράφι." });
      Object.assign(productsOf(copy), { items: { [`${basin} with Shelf`]: { alts: { "images/shelf.jpg": { el: "Νιπτήρας με ράφι", en: `${basin} with Shelf, on a white ground` } } } } });
    });
    expect(slugs(family(withProducts(product(basin, null, "images/basin.jpg"), shelf), site))).toContain("tap-test-rivo-teseo-75-wall-hung-single-hole-washbasin-with-shelf");
  });

  it("takes a kept product's own picture, listed by the left-out product too, for no picture of the left-out product", () => {
    const collected = edited(WITH_THIRD, (copy) => {
      const mixer = collectedProducts(copy)[0] as Loose;
      mixer.images = [...(mixer.images as Loose[]), { file: "images/rv900.jpg", url: null, pageUrl: null, kind: "product", caption: null, width: 1500, height: 1500 }];
    });
    expect(family(collected, LEFT).pictures.map((picture) => picture.to)).toContain("/media/tap-test/tap-test-rivo-rv-100/rv900.webp");
  });

  it("reads a code as a whole: a kept part «Built-in part: RV 9001» does not name «RV 900»", () => {
    const collected = edited(WITH_THIRD, (copy) => Object.assign(collectedProducts(copy)[0] as Loose, { separate: [{ text: "Built-in part: RV 9001", sourceUrl: "https://www.example.org/rivo/rv100" }] }));
    const site = edited(LEFT, (copy) => {
      Object.assign(productsOf(copy), { separate: true });
      Object.assign((copy as { glossary: Loose }).glossary, { "Built-in part: RV 9001": "Εντοιχιζόμενο τμήμα: RV 9001" });
    });
    expect(family(collected, site).products[0]?.scope?.separate).toEqual([{ el: "Εντοιχιζόμενο τμήμα: RV 9001", en: "Built-in part: RV 9001" }]);
  });

  it.each([
    ["its address", "See tap-test-rivo-rv-900.", /"RV 900" is left out, but the record tap-test-rivo still names it \(unknown\[0\]\)/u],
    ["its own picture", "The picture images/rv900.jpg is not shown.", /"RV 900" is left out, but the record tap-test-rivo still names it \(unknown\[0\]\)/u],
  ])("refuses a sentence of the collection's unknown that names %s", (_name, sentence, message) => {
    expect(() => family(WITH_THIRD, edited(LEFT, (copy) => Object.assign(copy as Loose, { unknown: [sentence] })))).toThrow(message);
  });

  it("reads no note of the sidecar's, which is never written: a note may name the left-out product's picture", () => {
    expect(family(WITH_THIRD, edited(LEFT, (copy) => Object.assign(copy as Loose, { notes: ["images/rv900.jpg"] }))).products).toHaveLength(2);
  });
});
