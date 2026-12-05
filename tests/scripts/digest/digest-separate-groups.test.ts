// Parts sold separately that are articles a visitor picks (Fima Slide's handles and rosettes, by the owner's word of
// 2026-12-05): products.separateGroups keys each group by the printed part that heads it, as finishGroups keys its
// headings, with its id and that part's Greek, and names its articles, each by the part's printed text, the name and code
// that text prints and its picture. On a product that prints the heading and an article, each article is an option of
// the group with `separate: true`, labelled by the heading as printed, after the product's own finishes, which do not
// change; the heading and the articles leave the scope's separate list, so that the page states each once
// (scripts/lib/digest/separate-groups.ts). Every value here is invented.
import { describe, expect, it } from "vitest";
import { ProductSchema } from "../../../lib/content/schemas/records.ts";
import { digestCollection } from "../../../scripts/lib/digest/digest.ts";
import { edited, FAMILY_BRAND_SIDECAR, FAMILY_COLLECTED, FAMILY_SIDECAR, input } from "./fixtures.ts";

const FOLDER = "scraping/TAP-TEST/RIVO";
const family = (collected: unknown, site: unknown) => digestCollection(input(collected, site, FAMILY_BRAND_SIDECAR, FOLDER));

type Loose = Record<string, unknown>;
const mixerOf = (copy: unknown): Loose => (copy as { products: Loose[] }).products[0] as Loose;
const productsOf = (copy: unknown): Loose => (copy as { products: Loose }).products;
const glossaryOf = (copy: unknown): Loose => (copy as { glossary: Loose }).glossary;

const PAGE = "https://www.example.org/rivo/rv100";
const TIE = "For a different handle order article RH 10 separately";
const TIE_EL = "Για άλλη λαβή παραγγέλνεται χωριστά ο κωδικός RH 10";
const WALNUT = "Walnut handle: RH 10 LS";
const MB = "RH 10 MB";
const BODY = "Built-in part: RB 20";
const parts = (texts: readonly string[]) => texts.map((text) => ({ text, sourceUrl: PAGE }));

/** The mixer prints the tie sentence, two handles (one by its code alone) and the built-in part; the handle's own page names a picture. */
const WITH_ARTICLES = edited(FAMILY_COLLECTED, (copy) => {
  mixerOf(copy).separate = parts([TIE, WALNUT, MB, BODY]);
  ((copy as { collection: Loose }).collection.images as Loose[]).push({ file: "images/rh10-ls.jpg", url: null, pageUrl: null, sourceUrl: "https://www.example.org/rh10ls", kind: "option", option: "RH 10 LS", caption: null, width: 800, height: 800 });
});

const WALNUT_ARTICLE = { part: WALNUT, name: "Walnut handle", code: "RH 10 LS", picture: { image: "images/rh10-ls.jpg", proof: "The handle's own page names this picture." } };
const MB_ARTICLE = { part: MB, name: MB, code: MB };
const HANDLES = { id: "handle", el: TIE_EL, articles: [WALNUT_ARTICLE, MB_ARTICLE] };

const showing = (groups: Loose, site: unknown = FAMILY_SIDECAR) =>
  edited(site, (copy) => {
    Object.assign(productsOf(copy), { separate: true, separateGroups: groups });
    // The picture's tie to its article, which the digest checks and the record does not show.
    (copy as Loose).leftOut = { ...((copy as Loose).leftOut as Loose | undefined), "collection.images[].option": "The article whose own page names the picture." };
    Object.assign(glossaryOf(copy), { [TIE]: TIE_EL, [WALNUT]: "Λαβή από ξύλο καρυδιάς: RH 10 LS", [MB]: MB, [BODY]: "Εντοιχιζόμενο τμήμα: RB 20", "Walnut handle": "Λαβή από ξύλο καρυδιάς" });
  });

const SHOWN = showing({ [TIE]: HANDLES });
const GROUP = { el: TIE_EL, en: TIE };
const CHROME = { id: "chrome", name: "Chrome", swatch: "/media/tap-test/rivo/swatch-chrome.webp", status: "documented", note: { el: "RV 100 CR", en: "RV 100 CR" } };

describe("a group of parts sold separately shown as articles of their own", () => {
  it("makes each article an option of the group its heading labels, after the product's own finishes; the heading and the articles leave the separate list", () => {
    const mixer = family(WITH_ARTICLES, SHOWN).products[0];
    expect(mixer?.finishes).toEqual([
      CHROME,
      { id: "handle-walnut-handle", name: { el: "Λαβή από ξύλο καρυδιάς", en: "Walnut handle" }, swatch: "/media/tap-test/rivo/rh10-ls.webp", status: "documented", note: { el: "RH 10 LS", en: "RH 10 LS" }, group: GROUP, separate: true },
      { id: "handle-rh-10-mb", name: MB, swatch: null, status: "documented", group: GROUP, separate: true },
    ]);
    expect(mixer?.scope?.separate).toEqual([{ el: "Εντοιχιζόμενο τμήμα: RB 20", en: BODY }]);
    expect(() => ProductSchema.parse(mixer)).not.toThrow();
  });

  it("leaves a product with no other part without the separate list, and writes each article's picture once, in the collection's folder", () => {
    const collected = edited(WITH_ARTICLES, (copy) => {
      mixerOf(copy).separate = parts([TIE, WALNUT, MB]);
    });
    const digest = family(collected, SHOWN);
    expect(digest.products[0]?.scope).toBeUndefined();
    expect(digest.pictures.map((picture) => picture.to)).toContain("/media/tap-test/rivo/rh10-ls.webp");
  });

  it("gives a product that prints the heading and no article no group, and keeps the heading among its parts", () => {
    const collected = edited(WITH_ARTICLES, (copy) => {
      (copy as { products: Loose[] }).products[1] = { ...((copy as { products: Loose[] }).products[1] as Loose), separate: parts([TIE]) };
    });
    const spout = family(collected, SHOWN).products[1];
    expect(spout?.finishes).toEqual([]);
    expect(spout?.scope?.separate).toEqual([{ el: TIE_EL, en: TIE }]);
  });

  it("changes nothing without the sidecar's word: the parts stay on the separate list", () => {
    const plain = family(WITH_ARTICLES, edited(SHOWN, (copy) => delete productsOf(copy).separateGroups)).products[0];
    expect(plain?.finishes).toEqual([CHROME]);
    expect(plain?.scope?.separate.map((line) => line.en)).toEqual([TIE, WALNUT, MB, BODY]);
  });

  it("lists the articles in the product's printed order", () => {
    const collected = edited(WITH_ARTICLES, (copy) => {
      mixerOf(copy).separate = parts([TIE, MB, "Wall rosette, ordered apart", "Rosette: RR 4", WALNUT]);
    });
    const rosettes = { id: "rosette", el: "Ροζέτα τοίχου, παραγγέλνεται χωριστά", articles: [{ part: "Rosette: RR 4", name: "Rosette", code: "RR 4" }] };
    const site = edited(showing({ [TIE]: HANDLES, "Wall rosette, ordered apart": rosettes }), (copy) => Object.assign(glossaryOf(copy), { Rosette: "Ροζέτα" }));
    const finishes = family(collected, site).products[0]?.finishes ?? [];
    expect(finishes.map((finish) => finish.id)).toEqual(["chrome", "handle-rh-10-mb", "rosette-rosette", "handle-walnut-handle"]);
    expect(finishes[2]?.group).toEqual({ el: "Ροζέτα τοίχου, παραγγέλνεται χωριστά", en: "Wall rosette, ordered apart" });
  });

  it("still asks each article's document page among the product's cites", () => {
    const collected = edited(WITH_ARTICLES, (copy) => {
      const mixer = mixerOf(copy);
      (mixer.separate as Loose[])[1] = { text: WALNUT, sourceUrl: "rivo-catalogue.pdf#page=9" };
      mixer.cites = ["rivo-catalogue.pdf#page=3"];
    });
    expect(() => family(collected, SHOWN)).toThrow(/collected\.json: products\[0\]\.separate\[1\]\.sourceUrl: "rivo-catalogue\.pdf#page=9" is shown and is not among the product's cites/u);
  });

  /** The sidecar of SHOWN with its one group changed. */
  const withGroup = (change: (group: Loose) => void) => showing({ [TIE]: edited(HANDLES as Loose, change) });
  const article = (group: Loose, at: number): Loose => (group.articles as Loose[])[at] as Loose;

  it.each([
    ["an article with no code", withGroup((group) => delete article(group, 1).code), /site\.json: products\.separateGroups\.For a different handle order article RH 10 separately\.articles\[1\]\.code: /u],
    ["a code its part does not print", withGroup((group) => Object.assign(article(group, 0), { code: "RH 10 LX" })), /products\.separateGroups\["For a different handle order article RH 10 separately"\]\.articles\[0\]\.code: "RH 10 LX" is not printed in its part "Walnut handle: RH 10 LS"/u],
    ["a name its part does not print", withGroup((group) => Object.assign(article(group, 0), { name: "Oak handle" })), /\.articles\[0\]\.name: "Oak handle" is not printed in its part "Walnut handle: RH 10 LS"/u],
    ["a part no product prints", withGroup((group) => (group.articles as Loose[]).push({ part: "Oak handle: RH 10 OK", name: "Oak handle", code: "RH 10 OK" })), /\.articles\[2\]\.part: no product of collected\.json prints the part "Oak handle: RH 10 OK"/u],
    ["an article named twice", withGroup((group) => (group.articles as Loose[]).push(MB_ARTICLE)), /\.articles\[2\]\.part: "RH 10 MB" is an article of products\.separateGroups\["For a different handle order article RH 10 separately"\]\.articles\[1\] already/u],
    ["a heading that is an article too", withGroup((group) => (group.articles as Loose[]).push({ part: TIE, name: "handle", code: "RH 10" })), /\.articles\[2\]\.part: "For a different handle order article RH 10 separately" heads a group: it cannot be an article too/u],
    ["a picture collected.json does not list", withGroup((group) => Object.assign(article(group, 0), { picture: { image: "images/rh10-oak.jpg", proof: "Seen." } })), /\.articles\[0\]\.picture\.image: "images\/rh10-oak\.jpg" is not an image of collected\.json/u],
    ["a heading no product prints", showing({ [TIE]: HANDLES, "Order a rosette apart": { id: "rosette", el: "Ροζέτα", articles: [{ part: BODY, name: "Built-in part", code: "RB 20" }] } }), /products\.separateGroups\["Order a rosette apart"\]: no product of collected\.json prints the part "Order a rosette apart"/u],
    ["a heading named twice", showing({ [TIE]: HANDLES, [`${TIE} `]: { id: "other", el: "Άλλη", articles: [{ part: BODY, name: "Built-in part", code: "RB 20" }] } }), /products\.separateGroups\["For a different handle order article RH 10 separately "\]: the heading of products\.separateGroups\["For a different handle order article RH 10 separately"\] again, with other white space/u],
    ["two groups with one id", showing({ [TIE]: HANDLES, [BODY]: { id: "handle", el: "Τμήμα", articles: [{ part: MB, name: MB, code: MB }] } }), /products\.separateGroups\["Built-in part: RB 20"\]\.id: "handle" is the id of products\.separateGroups\["For a different handle order article RH 10 separately"\]/u],
    ["two groups with one Greek", showing({ [TIE]: HANDLES, [BODY]: { id: "part", el: TIE_EL, articles: [{ part: MB, name: MB, code: MB }] } }), /products\.separateGroups\["Built-in part: RB 20"\]\.el: "Για άλλη λαβή παραγγέλνεται χωριστά ο κωδικός RH 10" is the Greek of products\.separateGroups\["For a different handle order article RH 10 separately"\]/u],
    [
      "articles where the sidecar shows no parts sold separately",
      edited(SHOWN, (copy) => {
        delete productsOf(copy).separate;
        (copy as Loose).leftOut = { ...((copy as Loose).leftOut as Loose), "products[].separate": "The parts, not shown." };
      }),
      /site\.json: products\.separateGroups: its articles are parts sold separately, which products\.separate shows: give it/u,
    ],
  ])("refuses %s", (_name, site, message) => {
    expect(() => family(WITH_ARTICLES, site)).toThrow(message);
  });

  it("refuses an article that is also a finish of the product: a group holds articles or finishes, not both", () => {
    const collected = edited(WITH_ARTICLES, (copy) => (mixerOf(copy).separate as Loose[]).push({ text: "Chrome: RH 10 CR", sourceUrl: PAGE }));
    const site = withGroup((group) => (group.articles as Loose[]).push({ part: "Chrome: RH 10 CR", name: "Chrome", code: "RH 10 CR" }));
    expect(() => family(collected, site)).toThrow(/\.articles\[2\]\.name: "Chrome" is a finish of "Rivo basin mixer": a group holds articles or finishes, not both/u);
  });

  it("refuses a group labelled as a group of the product's own finishes", () => {
    const collected = edited(WITH_ARTICLES, (copy) => {
      mixerOf(copy).finishGroups = [{ heading: "Body", finishes: ["Chrome"] }];
    });
    const site = edited(SHOWN, (copy) => Object.assign(productsOf(copy), { finishGroups: { headings: { Body: { id: "body", el: TIE_EL } } } }));
    expect(() => family(collected, site)).toThrow(/products\.separateGroups\["For a different handle order article RH 10 separately"\]: "Rivo basin mixer" shows its own finishes under "Για άλλη λαβή παραγγέλνεται χωριστά ο κωδικός RH 10": a group holds articles or finishes, not both/u);
  });

  it("refuses an article's id that one of the product's own finishes already has", () => {
    const collected = edited(WITH_ARTICLES, (copy) => {
      const mixer = mixerOf(copy);
      (mixer.finishes as Loose[]).push({ name: "Matt Black", code: "RV 100 NO" });
      (mixer.separate as Loose[]).push({ text: "Black: RH 10 BK", sourceUrl: PAGE });
    });
    const site = edited(showing({ [TIE]: { id: "matt", el: TIE_EL, articles: [WALNUT_ARTICLE, { part: "Black: RH 10 BK", name: "Black", code: "RH 10 BK" }] } }), (copy) =>
      Object.assign(glossaryOf(copy), { Black: "Μαύρο" }),
    );
    expect(() => family(collected, site)).toThrow(/\.articles\[1\]: its id "matt-black" is the id of another option of "Rivo basin mixer"/u);
  });

  it("refuses an article's picture that collected.json ties to another article: two pictures swapped", () => {
    const collected = edited(WITH_ARTICLES, (copy) =>
      ((copy as { collection: Loose }).collection.images as Loose[]).push({ file: "images/rh10-mb.jpg", url: null, pageUrl: null, sourceUrl: "https://www.example.org/rh10mb", kind: "option", option: MB, caption: null, width: 800, height: 800 }),
    );
    const site = withGroup((group) => {
      Object.assign(article(group, 0), { picture: { image: "images/rh10-mb.jpg", proof: "Swapped." } });
      Object.assign(article(group, 1), { picture: { image: "images/rh10-ls.jpg", proof: "Swapped." } });
    });
    expect(() => family(collected, site)).toThrow(/\.articles\[0\]\.picture\.image: "images\/rh10-mb\.jpg" is the picture collected\.json ties to RH 10 MB, not to RH 10 LS/u);
  });

  it("refuses an article's picture that collected.json ties to no article", () => {
    const site = withGroup((group) => Object.assign(article(group, 0), { picture: { image: "images/rv100.jpg", proof: "The mixer's own picture." } }));
    expect(() => family(WITH_ARTICLES, site)).toThrow(/\.articles\[0\]\.picture\.image: "images\/rv100\.jpg" is a picture collected\.json ties to no article: its entry names no option/u);
  });

  it("refuses an article's part that a shown feature prints, as it refuses any part: show it in one list", () => {
    const collected = edited(WITH_ARTICLES, (copy) => Object.assign(mixerOf(copy), { features: [WALNUT] }));
    const site = edited(SHOWN, (copy) => Object.assign(productsOf(copy), { features: true }));
    expect(() => family(collected, site)).toThrow(/collected\.json: products\[0\]\.separate\[1\]: "Walnut handle: RH 10 LS" is printed in the shown feature "Walnut handle: RH 10 LS": show it in one list/u);
  });

  it("refuses a summary that states one of its articles: the page would state it twice", () => {
    const site = edited(SHOWN, (copy) => Object.assign(productsOf(copy), { items: { "RV 100": { summary: { el: "Λαβή από ξύλο καρυδιάς: RH 10 LS.", en: `${WALNUT}.` } } } }));
    const collected = edited(WITH_ARTICLES, (copy) => Object.assign(mixerOf(copy), { description: `Single-lever basin mixer. ${WALNUT}.` }));
    expect(() => family(collected, site)).toThrow(/products\.separateGroups\["For a different handle order article RH 10 separately"\]: the summary of "Rivo basin mixer" states its article "Walnut handle: RH 10 LS": the page would state it twice; give the product another summary/u);
  });

  it("reads a code with a slash or a hyphen after it as another code: «Spare screw: RH 10 LS/2» stays a part beside the group", () => {
    const collected = edited(WITH_ARTICLES, (copy) => (mixerOf(copy).separate as Loose[]).push({ text: "Spare screw: RH 10 LS/2", sourceUrl: PAGE }));
    const site = edited(SHOWN, (copy) => Object.assign(glossaryOf(copy), { "Spare screw: RH 10 LS/2": "Βίδα: RH 10 LS/2" }));
    expect(family(collected, site).products[0]?.scope?.separate.map((line) => line.en)).toEqual([BODY, "Spare screw: RH 10 LS/2"]);
  });

  it("refuses two articles whose names make one id", () => {
    const collected = edited(WITH_ARTICLES, (copy) => (mixerOf(copy).separate as Loose[]).push({ text: "Walnut Handle: RH 10 WH", sourceUrl: PAGE }));
    const site = edited(
      withGroup((group) => (group.articles as Loose[]).push({ part: "Walnut Handle: RH 10 WH", name: "Walnut Handle", code: "RH 10 WH" })),
      (copy) => Object.assign(glossaryOf(copy), { "Walnut Handle": "Λαβή καρυδιάς" }),
    );
    expect(() => family(collected, site)).toThrow(/\.articles\[2\]: its id "handle-walnut-handle" is the id of another option of "Rivo basin mixer"/u);
  });

  it("refuses an article whose code another article has", () => {
    const collected = edited(WITH_ARTICLES, (copy) => (mixerOf(copy).separate as Loose[]).push({ text: "Dark walnut: RH 10 LS", sourceUrl: PAGE }));
    const site = withGroup((group) => (group.articles as Loose[]).push({ part: "Dark walnut: RH 10 LS", name: "Dark walnut", code: "RH 10 LS" }));
    expect(() => family(collected, site)).toThrow(/\.articles\[2\]\.code: "RH 10 LS" is the code of products\.separateGroups\["For a different handle order article RH 10 separately"\]\.articles\[0\]/u);
  });

  it("refuses an article printed without its group's heading", () => {
    const collected = edited(WITH_ARTICLES, (copy) => {
      mixerOf(copy).separate = parts([WALNUT, MB, BODY]);
      (copy as { products: Loose[] }).products[1] = { ...((copy as { products: Loose[] }).products[1] as Loose), separate: parts([TIE]) };
    });
    expect(() => family(collected, SHOWN)).toThrow(/collected\.json: products\[0\]\.separate\[0\]: "Walnut handle: RH 10 LS" is an article of the group "For a different handle order article RH 10 separately", which "Rivo basin mixer" does not print/u);
  });

  it("refuses an article that another part still names: the page would state it twice", () => {
    const collected = edited(WITH_ARTICLES, (copy) => (mixerOf(copy).separate as Loose[]).push({ text: "Order RH 10 LS for a second handle", sourceUrl: PAGE }));
    const site = edited(SHOWN, (copy) => Object.assign(glossaryOf(copy), { "Order RH 10 LS for a second handle": "Για δεύτερη λαβή, ο κωδικός RH 10 LS" }));
    expect(() => family(collected, site)).toThrow(/collected\.json: products\[0\]\.separate\[4\]: "Order RH 10 LS for a second handle" names RH 10 LS, which the group "For a different handle order article RH 10 separately" shows: the page would state it twice/u);
  });

  it("refuses a summary that states its group's heading: the page would state it twice", () => {
    const site = edited(SHOWN, (copy) => Object.assign(productsOf(copy), { items: { "RV 100": { summary: { el: `${TIE_EL}.`, en: `${TIE}.` } } } }));
    const collected = edited(WITH_ARTICLES, (copy) => Object.assign(mixerOf(copy), { description: `Single-lever basin mixer. ${TIE}.` }));
    expect(() => family(collected, site)).toThrow(/products\.separateGroups\["For a different handle order article RH 10 separately"\]: the summary of "Rivo basin mixer" states this heading of its group: the page would state it twice; give the product another summary/u);
  });
});

// The type line in place of a summary that would state a group's heading: without products.separateGroups, so that what
// these two say before the code is the summary's own check.
describe("a summary that is the type line the record shows", () => {
  const capitals = edited(FAMILY_COLLECTED, (copy) => Object.assign(mixerOf(copy), { type: "BASIN MIXER" }));
  const summarised = (typeLines: Loose) =>
    edited(FAMILY_SIDECAR, (copy) => {
      Object.assign(productsOf(copy), { typeLines, items: { "RV 100": { summary: { el: "Μπαταρία νιπτήρα", en: "Basin mixer" } } } });
      Object.assign(glossaryOf(copy), { "BASIN MIXER": "ΜΠΑΤΑΡΙΑ ΝΙΠΤΗΡΑ" });
    });

  it("is accepted where the sidecar sets the printed type line in sentence case", () => {
    const mixer = family(capitals, summarised({ "BASIN MIXER": { el: "Μπαταρία νιπτήρα", en: "Basin mixer" } })).products[0];
    expect(mixer?.summary).toEqual({ el: "Μπαταρία νιπτήρα", en: "Basin mixer" });
    expect(mixer?.type).toEqual({ el: "Μπαταρία νιπτήρα", en: "Basin mixer" });
  });

  it("is refused in sentence case where the record shows the type line as printed", () => {
    const collected = capitals;
    const site = summarised({});
    expect(() => family(collected, site)).toThrow(/products\.items\["RV 100"\]\.summary\.en: "Basin mixer" is not a sentence of the printed description, name, type or specs of this product/u);
  });
});
