// A product page that prints its finishes in groups (Ceramica Cielo's: a washbasin's ceramic colours, a cabinet's
// lacquers and woods, one colour printed in two of them), shown in those groups where the sidecar says so
// (products.finishGroups, scripts/lib/digest/finish-groups.ts): the record lists each finish once in every group that
// prints it, in the printed order, under the group's heading as printed (its Greek the sidecar's), each with its own id;
// a finish one source prints in a group and another does not stays off the page with the note. Without the sidecar's
// word, the printed groups stop the digest until leftOut names them, as every printed field does. Every value here is
// invented.
import { describe, expect, it } from "vitest";
import { ProductSchema } from "../../../lib/content/schemas/records.ts";
import { digestCollection } from "../../../scripts/lib/digest/digest.ts";
import { edited, FAMILY_BRAND_SIDECAR, FAMILY_COLLECTED, FAMILY_SIDECAR, input } from "./fixtures.ts";

const FOLDER = "scraping/TAP-TEST/RIVO";
const family = (collected: unknown, site: unknown) => digestCollection(input(collected, site, FAMILY_BRAND_SIDECAR, FOLDER));

type Loose = Record<string, unknown>;
const firstProduct = (copy: unknown): Loose => (copy as { products: Loose[] }).products[0] as Loose;
const productsOf = (copy: unknown): Loose => (copy as { products: Loose }).products;

/** The mixer prints its body in two finishes and its handle in one of them, under two headings. */
const GROUPED = edited(FAMILY_COLLECTED, (copy) => {
  firstProduct(copy).finishes = [
    { name: "Chrome", code: "RV 100 CR" },
    { name: "Matt Black", code: null },
  ];
  firstProduct(copy).finishGroups = [
    { heading: "Body finishes", finishes: ["Chrome", "Matt Black"] },
    { heading: "Handle finishes", finishes: ["Chrome"] },
  ];
});

const HEADINGS = {
  "Body finishes": { id: "body", el: "Φινιρίσματα σώματος" },
  "Handle finishes": { id: "handle", el: "Φινιρίσματα λαβής" },
};

const showing = (groups: unknown) => edited(FAMILY_SIDECAR, (copy) => Object.assign(productsOf(copy), { finishGroups: groups }));
const SHOWS = showing({ headings: HEADINGS });

describe("a product's finishes in the groups its page prints", () => {
  it("lists each finish once in every group that prints it, in the printed order, under the group's heading", () => {
    const mixer = family(GROUPED, SHOWS).products[0];
    expect(mixer?.finishes).toEqual([
      {
        id: "body-chrome",
        name: "Chrome",
        swatch: "/media/tap-test/rivo/swatch-chrome.webp",
        status: "documented",
        note: { el: "RV 100 CR", en: "RV 100 CR" },
        group: { el: "Φινιρίσματα σώματος", en: "Body finishes" },
      },
      { id: "body-matt-black", name: "Matt Black", swatch: null, status: "documented", group: { el: "Φινιρίσματα σώματος", en: "Body finishes" } },
      {
        id: "handle-chrome",
        name: "Chrome",
        swatch: "/media/tap-test/rivo/swatch-chrome.webp",
        status: "documented",
        note: { el: "RV 100 CR", en: "RV 100 CR" },
        group: { el: "Φινιρίσματα λαβής", en: "Handle finishes" },
      },
    ]);
    expect(() => ProductSchema.parse(mixer)).not.toThrow();
  });

  it("keeps a finish off its group while the maker's sources disagree, with the note in the product's unknown", () => {
    const note = "The sheet prints no matt black body; the page does.";
    const mixer = family(GROUPED, showing({ headings: HEADINGS, withheld: [{ product: "RV 100", heading: "Body finishes", finish: "Matt Black", note }] })).products[0];
    expect(mixer?.finishes.map((finish) => finish.id)).toEqual(["body-chrome", "handle-chrome"]);
    expect(mixer?.unknown).toContain(note);
  });

  it("leaves the finishes as before where the sidecar does not ask, once leftOut names the printed groups", () => {
    const site = edited(FAMILY_SIDECAR, (copy) => Object.assign(copy as Loose, { leftOut: { "products[].finishGroups": "The page's groups are not shown." } }));
    expect(family(GROUPED, site).products[0]?.finishes.map((finish) => finish.id)).toEqual(["chrome", "matt-black"]);
    expect(() => family(GROUPED, FAMILY_SIDECAR)).toThrow(/site\.json: leftOut: collected\.json prints products\[\]\.finishGroups, which the record does not show/u);
  });

  it("maps the printed groups, so that leftOut may no longer name them", () => {
    const site = edited(SHOWS, (copy) => Object.assign(copy as Loose, { leftOut: { "products[].finishGroups": "Shown." } }));
    expect(() => family(GROUPED, site)).toThrow(/site\.json: leftOut\["products\[\]\.finishGroups"\]: collected\.json prints nothing there that the record leaves out/u);
  });

  it.each([
    ["a printed heading with no entry", GROUPED, showing({ headings: { "Body finishes": HEADINGS["Body finishes"] } }), /site\.json: products\.finishGroups\.headings: no entry for the heading "Handle finishes" that "Rivo basin mixer" prints/u],
    ["an entry no product prints", GROUPED, showing({ headings: { ...HEADINGS, "Spout finishes": { id: "spout", el: "Φινιρίσματα στομίου" } } }), /site\.json: products\.finishGroups\.headings\["Spout finishes"\]: no product of collected\.json prints this heading/u],
    ["two headings with one id", GROUPED, showing({ headings: { ...HEADINGS, "Handle finishes": { id: "body", el: "Φινιρίσματα λαβής" } } }), /site\.json: products\.finishGroups\.headings\["Handle finishes"\]\.id: "body" is the id of another heading/u],
    [
      "a withheld finish its group does not print",
      GROUPED,
      showing({ headings: HEADINGS, withheld: [{ product: "RV 100", heading: "Handle finishes", finish: "Matt Black", note: "A note." }] }),
      /site\.json: products\.finishGroups\.withheld\[0\]\.finish: "Rivo basin mixer" prints no "Matt Black" under "Handle finishes"/u,
    ],
    [
      "a withheld finish of a product collected.json does not have",
      GROUPED,
      showing({ headings: HEADINGS, withheld: [{ product: "RV 999", heading: "Body finishes", finish: "Chrome", note: "A note." }] }),
      /site\.json: products\.finishGroups\.withheld\[0\]\.product: no product of collected\.json has the code or name "RV 999"/u,
    ],
    [
      "a group naming a finish the product's list does not print",
      edited(GROUPED, (copy) => {
        firstProduct(copy).finishGroups = [{ heading: "Body finishes", finishes: ["Chrome", "Satin"] }, { heading: "Handle finishes", finishes: ["Matt Black"] }];
      }),
      SHOWS,
      /collected\.json: products\[0\]\.finishGroups: "Satin" is not a finish of "Rivo basin mixer"/u,
    ],
    [
      "a finish no group of the product prints",
      edited(GROUPED, (copy) => {
        firstProduct(copy).finishGroups = [{ heading: "Body finishes", finishes: ["Chrome"] }, { heading: "Handle finishes", finishes: ["Chrome"] }];
      }),
      SHOWS,
      /collected\.json: products\[0\]\.finishGroups: "Rivo basin mixer" prints "Matt Black" in no group/u,
    ],
    [
      "a product that prints finishes and no group",
      edited(GROUPED, (copy) => {
        delete firstProduct(copy).finishGroups;
      }),
      SHOWS,
      /collected\.json: products\[0\]\.finishGroups: "Rivo basin mixer" prints its finishes in no group/u,
    ],
    [
      "a finish printed twice in one group",
      edited(GROUPED, (copy) => {
        firstProduct(copy).finishGroups = [{ heading: "Body finishes", finishes: ["Chrome", "Matt Black", "Chrome"] }, { heading: "Handle finishes", finishes: ["Chrome"] }];
      }),
      SHOWS,
      /collected\.json: products\[0\]\.finishGroups\[0\]: "Chrome" is printed twice under "Body finishes"/u,
    ],
    [
      "two groups of one product with one Greek heading",
      GROUPED,
      showing({ headings: { ...HEADINGS, "Handle finishes": { id: "handle", el: "Φινιρίσματα σώματος" } } }),
      /site\.json: products\.finishGroups\.headings\["Handle finishes"\]\.el: "Φινιρίσματα σώματος" is also the Greek of "Body finishes", which "Rivo basin mixer" prints too/u,
    ],
    [
      "a name printed twice in a product's finishes",
      edited(GROUPED, (copy) => {
        firstProduct(copy).finishes = [
          { name: "Chrome", code: "RV 100 CR" },
          { name: "Matt Black", code: null },
          { name: "Chrome", code: "RV 100 CR2" },
        ];
      }),
      SHOWS,
      /collected\.json: products\[0\]\.finishes\[2\]: "Chrome" is printed twice in the finishes of "Rivo basin mixer"/u,
    ],
    [
      "a printed heading that is only an inherited property's name",
      edited(GROUPED, (copy) => {
        firstProduct(copy).finishGroups = [{ heading: "Body finishes", finishes: ["Chrome", "Matt Black"] }, { heading: "constructor", finishes: ["Chrome"] }];
      }),
      SHOWS,
      /site\.json: products\.finishGroups\.headings: no entry for the heading "constructor" that "Rivo basin mixer" prints/u,
    ],
    [
      "a withheld finish under a heading its product does not print",
      GROUPED,
      showing({ headings: HEADINGS, withheld: [{ product: "RV 100", heading: "Spout finishes", finish: "Chrome", note: "A note." }] }),
      /site\.json: products\.finishGroups\.withheld\[0\]\.heading: "Rivo basin mixer" prints no heading "Spout finishes"/u,
    ],
    [
      "a heading printed twice by one product",
      edited(GROUPED, (copy) => {
        firstProduct(copy).finishGroups = [
          { heading: "Body finishes", finishes: ["Chrome"] },
          { heading: "Body finishes", finishes: ["Matt Black"] },
          { heading: "Handle finishes", finishes: ["Chrome"] },
        ];
      }),
      SHOWS,
      /collected\.json: products\[0\]\.finishGroups\[1\]: "Rivo basin mixer" prints the heading "Body finishes" twice/u,
    ],
    [
      "two finishes of one product whose ids join to one",
      edited(GROUPED, (copy) => {
        firstProduct(copy).finishes = [
          { name: "Chrome", code: null },
          { name: "Matt Black", code: null },
          { name: "Black", code: null },
        ];
        firstProduct(copy).finishGroups = [
          { heading: "Body finishes", finishes: ["Matt Black", "Chrome"] },
          { heading: "Handle finishes", finishes: ["Black"] },
        ];
      }),
      showing({ headings: { "Body finishes": { id: "body", el: "Φινιρίσματα σώματος" }, "Handle finishes": { id: "body-matt", el: "Φινιρίσματα λαβής" } } }),
      /site\.json: products\.finishGroups\.headings: the ids of "Matt Black" under "Body finishes" and "Black" under "Handle finishes" join to one, "body-matt-black", in "Rivo basin mixer"/u,
    ],
  ])("refuses %s", (_name, collected, site, message) => {
    expect(() => family(collected, site)).toThrow(message);
  });
});
