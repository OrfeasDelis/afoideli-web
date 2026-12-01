// A document the owner supplied by hand (a maker's price list): collected.json holds it with no file and no address, so
// that the digest can neither copy it nor offer it, and the facts read from it cite it by its title («LISTINO
// 2026.pdf#page=12»). Its source line names it with the pages cited and its own day, and no file (scripts/lib/digest/
// cites.ts, and the collection's sources). A document with an address keeps the rule of the others. Every value here is
// invented.
import { describe, expect, it } from "vitest";
import { digestCollection } from "../../../scripts/lib/digest/digest.ts";
import { edited, FAMILY_BRAND_SIDECAR, FAMILY_COLLECTED, FAMILY_SIDECAR, input } from "./fixtures.ts";

const FOLDER = "scraping/TAP-TEST/RIVO";
const family = (collected: unknown) => digestCollection(input(collected, FAMILY_SIDECAR, FAMILY_BRAND_SIDECAR, FOLDER));

type Loose = Record<string, unknown>;
const collectionOf = (copy: unknown): Loose => (copy as { collection: Loose }).collection;
const firstProduct = (copy: unknown): Loose => (copy as { products: Loose[] }).products[0] as Loose;

const LIST = { file: null, url: null, title: "LISTINO 2026.pdf", kind: "price list", pages: 40, textFile: null, retrieved: "2026-12-01" };

/** The mixer's flow rate is printed on page 12 of the price list the owner supplied; the list's page 3 prints its finishes. */
const SUPPLIED = edited(FAMILY_COLLECTED, (copy) => {
  const collection = collectionOf(copy);
  collection.documents = [...(collection.documents as unknown[]), LIST];
  (collection.finishes as Loose[])[1] = { ...(collection.finishes as Loose[])[1], sourceUrl: "LISTINO 2026.pdf#page=3" };
  const mixer = firstProduct(copy);
  mixer.specs = [
    { label: "Flow rate", value: "5 l/min", sourceUrl: "LISTINO 2026.pdf#page=12" },
    { label: null, value: "XX12" },
  ];
  mixer.cites = ["LISTINO 2026.pdf#page=12", "LISTINO 2026.pdf#page=3"];
});

describe("a document supplied by hand, held with no file and no address", () => {
  it("is cited by its title: the product's source line names it, the pages cited and its own day, and no file", () => {
    const mixer = family(SUPPLIED).products[0];
    expect(mixer?.sources).toEqual([
      { label: "Tap Test, website", file: null, url: "https://www.example.org/rivo/rv100", retrieved: "2026-11-15" },
      { label: "Tap Test, LISTINO 2026.pdf, price list (PDF)", file: null, page: "PDF pages 3, 12", retrieved: "2026-12-01" },
    ]);
  });

  it("names among the collection's sources the pages the collection's facts are read from", () => {
    expect(family(SUPPLIED).collection.sources).toContainEqual({ label: "Tap Test, LISTINO 2026.pdf, price list (PDF)", file: null, page: "PDF page 3", retrieved: "2026-12-01" });
  });

  it("is offered by no product and copied nowhere: the product's files stay its own", () => {
    const digest = family(SUPPLIED);
    expect(digest.products[0]?.downloads.map((download) => download.label)).toEqual([{ el: "Τεχνικό φύλλο", en: "Data sheet" }]);
    expect(JSON.stringify(digest)).not.toContain("/LISTINO");
  });

  it("is cited by its title only while it has no address: one with an address stays uncitable without its file", () => {
    const addressed = edited(SUPPLIED, (copy) => {
      const documents = collectionOf(copy).documents as Loose[];
      documents[1] = { ...documents[1], url: "https://www.example.org/listino.pdf" };
    });
    expect(() => family(addressed)).toThrow(
      /collected\.json: products\[0\]\.cites\[0\]: "LISTINO 2026\.pdf#page=12" cites LISTINO 2026\.pdf, which is not a document of this product or of the collection \(rv100-sheet\.pdf, rivo-catalogue\.pdf\)/u,
    );
  });

  it.each([
    // The collection's own fact (its finish on page 3) names the list first; the product's cite names the sheet.
    ["two documents supplied by hand under one title", { ...LIST, retrieved: "2026-12-02" }, "LISTINO 2026.pdf", "collection\\.finishes\\[1\\]\\.sourceUrl"],
    ["a document supplied by hand whose title is a product file's name", { ...LIST, title: "rv100-sheet.pdf" }, "rv100-sheet.pdf", "products\\[0\\]\\.cites"],
  ])("refuses %s: a cite could find either", (_name, other, name, field) => {
    const twice = edited(SUPPLIED, (copy) => {
      const collection = collectionOf(copy);
      collection.documents = [...(collection.documents as unknown[]), other];
      firstProduct(copy).cites = [...(firstProduct(copy).cites as string[]), `${name}#page=1`];
    });
    expect(() => family(twice)).toThrow(new RegExp(`collected\\.json: ${field}: two documents answer to the name ${name.replace(/\./gu, "\\.")}`, "u"));
  });
});

describe("the document pages the collection's copy draws on (collection.cites)", () => {
  const citing = (cites: readonly string[]) =>
    edited(SUPPLIED, (copy) => {
      collectionOf(copy).cites = cites;
    });

  it("join the pages its source line names", () => {
    expect(family(citing(["LISTINO 2026.pdf#page=9", "LISTINO 2026.pdf#page=3"])).collection.sources).toContainEqual({
      label: "Tap Test, LISTINO 2026.pdf, price list (PDF)",
      file: null,
      page: "PDF pages 3, 9",
      retrieved: "2026-12-01",
    });
  });

  it.each([
    ["a reference that is no document page", "LISTINO 2026.pdf", /collected\.json: collection\.cites\[0\]: "LISTINO 2026\.pdf" is not a document page/u],
    ["a page of no document of the collection", "rv100-sheet.pdf#page=1", /collected\.json: collection\.cites\[0\]: "rv100-sheet\.pdf#page=1" cites rv100-sheet\.pdf, which is not a document of the collection \(rivo-catalogue\.pdf, LISTINO 2026\.pdf\)/u],
  ])("refuses %s", (_name, cite, message) => {
    expect(() => family(citing([cite]))).toThrow(message);
  });
});
