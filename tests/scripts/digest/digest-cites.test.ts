// A product whose shown facts come from a collected document names that document among its sources (products[].cites,
// scripts/lib/digest/cites.ts): each cited page of one of its own documents, else of the collection's, gives one source
// line per document, with the pages and the day the file was retrieved. Once a product cites, every shown fact that
// points at a document page must be among its cites. Without cites nothing changes. Every value here is invented.
import { describe, expect, it } from "vitest";
import { digestCollection } from "../../../scripts/lib/digest/digest.ts";
import { edited, FAMILY_BRAND_SIDECAR, FAMILY_COLLECTED, FAMILY_SIDECAR, input } from "./fixtures.ts";

const FOLDER = "scraping/TAP-TEST/RIVO";
const family = (collected: unknown, site: unknown = FAMILY_SIDECAR) => digestCollection(input(collected, site, FAMILY_BRAND_SIDECAR, FOLDER));

type Loose = Record<string, unknown>;
const firstProduct = (copy: unknown): Loose => (copy as { products: Loose[] }).products[0] as Loose;

/** The mixer's flow rate is printed on page 2 of its data sheet, retrieved a day after its page. */
const FROM_SHEET = edited(FAMILY_COLLECTED, (copy) => {
  const mixer = firstProduct(copy);
  mixer.specs = [
    { label: "Flow rate", value: "5 l/min", sourceUrl: "rv100-sheet.pdf#page=2" },
    { label: null, value: "XX12" },
  ];
  mixer.documents = [{ file: "documents/rv100-sheet.pdf", url: "https://www.example.org/rv100.pdf", title: "Data sheet", kind: "technical", pages: 2, textFile: null, retrieved: "2026-11-16" }];
});
const citing = (cites: readonly string[], from: unknown = FROM_SHEET) => edited(from, (copy) => Object.assign(firstProduct(copy), { cites }));

describe("a product citing the documents its facts come from", () => {
  it("names each cited document once, with its pages and the day its file was retrieved", () => {
    const mixer = family(citing(["rv100-sheet.pdf#page=2", "rivo-catalogue.pdf#page=7", "rv100-sheet.pdf#page=1"])).products[0];
    expect(mixer?.sources).toEqual([
      { label: "Tap Test, website", file: null, url: "https://www.example.org/rivo/rv100", retrieved: "2026-11-15" },
      {
        label: "Tap Test, Data sheet, technical (PDF)",
        file: `${FOLDER}/documents/rv100-sheet.pdf`,
        url: "https://www.example.org/rv100.pdf",
        page: "PDF pages 1, 2",
        retrieved: "2026-11-16",
      },
      { label: "Tap Test, Catalogue, catalogue (PDF)", file: `${FOLDER}/documents/rivo-catalogue.pdf`, url: "https://www.example.org/rivo.pdf", page: "PDF page 7", retrieved: "2026-11-15" },
    ]);
  });

  it("leaves the sources as before where the product cites nothing", () => {
    expect(family(FROM_SHEET).products[0]?.sources).toEqual([{ label: "Tap Test, website", file: null, url: "https://www.example.org/rivo/rv100", retrieved: "2026-11-15" }]);
  });

  it("asks a shown feature printed on a document page to be cited too", () => {
    const NOTE = "The spout turns through 120 degrees.";
    const collected = edited(citing(["rv100-sheet.pdf#page=2"]), (copy) => Object.assign(firstProduct(copy), { features: [{ text: NOTE, sourceUrl: "rv100-sheet.pdf#page=1" }] }));
    const site = edited(FAMILY_SIDECAR, (copy) => {
      const sidecar = copy as { products: Loose; glossary: Loose };
      Object.assign(sidecar.products, { features: true });
      Object.assign(sidecar.glossary, { [NOTE]: "Το στόμιο περιστρέφεται κατά 120 μοίρες." });
    });
    expect(() => family(collected, site)).toThrow(/collected\.json: products\[0\]\.features\[0\]\.sourceUrl: "rv100-sheet\.pdf#page=1" is shown and is not among the product's cites/u);
    const cited = edited(collected, (copy) => Object.assign(firstProduct(copy), { cites: ["rv100-sheet.pdf#page=2", "rv100-sheet.pdf#page=1"] }));
    expect(family(cited, site).products[0]?.sources[1]?.page).toBe("PDF pages 1, 2");
  });

  it.each([
    ["a cite that is not a document page", citing(["rv100-sheet.pdf"]), /collected\.json: products\[0\]\.cites\[0\]: "rv100-sheet\.pdf" is not a document page \(«file\.pdf#page=n»\)/u],
    [
      "a cite of a document neither the product nor the collection holds",
      citing(["other.pdf#page=1"]),
      /collected\.json: products\[0\]\.cites\[0\]: "other\.pdf#page=1" cites other\.pdf, which is not a document of this product or of the collection \(rv100-sheet\.pdf, rivo-catalogue\.pdf\)/u,
    ],
    [
      "a shown fact whose document page the product does not cite",
      citing(["rivo-catalogue.pdf#page=7"]),
      /collected\.json: products\[0\]\.specs\[0\]\.sourceUrl: "rv100-sheet\.pdf#page=2" is shown and is not among the product's cites/u,
    ],
  ])("refuses %s", (_name, collected, message) => {
    expect(() => family(collected)).toThrow(message);
  });
});
