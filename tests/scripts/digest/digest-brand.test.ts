// A brand record from its brand.json alone (scripts/lib/digest/brand.ts): the collectors rewrite a maker's brand file,
// and the record is rewritten from it, while a collection's digest writes a brand record only when there is none.
import { describe, expect, it } from "vitest";
import { BrandSchema } from "../../../lib/content/schemas/records.ts";
import { brandRecordOf } from "../../../scripts/lib/digest/brand.ts";
import { parseBrandSidecar } from "../../../scripts/lib/digest/schemas.ts";
import { brandFolder, digestBrand } from "../../../scripts/digest-collected.ts";

const BRAND = parseBrandSidecar(
  {
    slug: "tap-test",
    name: "Tap Test",
    legal: "Tap Test S.p.A.",
    website: "https://www.example.org",
    summary: { el: "Μπαταρίες της Tap Test S.p.A.", en: "Mixers by Tap Test S.p.A." },
    documents: { "Journal.pdf": "RIVO/documents/Journal.pdf" },
    sources: [
      { label: "Tap Test, Journal, back cover", document: "Journal.pdf", page: "PDF page 9", retrieved: "2026-11-15" },
      { label: "Tap Test, website, About us", url: "https://www.example.org/about", page: "«mixers»", retrieved: "2026-11-20" },
    ],
    unknown: ["The Greek summary translates the English and awaits the owner's review."],
  },
  "scraping/TAP-TEST/brand.json",
);

describe("brandRecordOf", () => {
  it("writes the brand file's record, each source with its own retrieval date, the Greek's review noted", () => {
    const record = brandRecordOf(BRAND, "scraping/TAP-TEST", null);

    expect(() => BrandSchema.parse(record)).not.toThrow();
    expect(record).toEqual({
      id: "tap-test",
      slug: "tap-test",
      status: "review",
      sources: [
        { label: "Tap Test, Journal, back cover", file: "scraping/TAP-TEST/RIVO/documents/Journal.pdf", page: "PDF page 9", retrieved: "2026-11-15" },
        { label: "Tap Test, website, About us", file: null, url: "https://www.example.org/about", page: "«mixers»", retrieved: "2026-11-20" },
      ],
      unknown: ["The Greek summary translates the English and awaits the owner's review."],
      name: "Tap Test",
      legal: "Tap Test S.p.A.",
      website: "https://www.example.org",
      summary: { el: "Μπαταρίες της Tap Test S.p.A.", en: "Mixers by Tap Test S.p.A." },
    });
  });

  it("dates a source the brand file leaves undated by the collection's retrieval, and refuses one with neither", () => {
    const undated = { ...BRAND, sources: [{ label: "Tap Test, website", url: "https://www.example.org/" }] };

    expect(brandRecordOf(undated, "scraping/TAP-TEST", "2026-11-14").sources[0]?.retrieved).toBe("2026-11-14");
    expect(() => brandRecordOf(undated, "scraping/TAP-TEST", null)).toThrow(/scraping\/TAP-TEST\/brand\.json: sources\[0\]\.retrieved: give the date the source was read/);
  });
});

describe("the brand folder", () => {
  it("takes a brand folder, written as the records name it, and refuses anything else", () => {
    expect(brandFolder("./scraping/KRONOS/")).toBe("scraping/KRONOS");
    expect(() => brandFolder("scraping/KRONOS/KORE")).toThrow("give a brand folder, scraping/<BRAND>");
  });

  it("names a missing brand file and writes nothing", () => {
    expect(() => digestBrand("scraping/NO-SUCH-BRAND")).toThrow("scraping/NO-SUCH-BRAND/brand.json: the file does not exist");
  });
});
