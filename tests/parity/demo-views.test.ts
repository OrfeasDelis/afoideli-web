// The demo's views without bundle.js (components/ds-preview/demo). The preview route does not load the original design
// package's bundle.js, so the demo listing's facets, the demo's search index and the one dictionary word the views
// show from content are read from the demo data and the site's files; here each is proven equal to what the original
// itself gives, in both languages. The demo's files resolve to their vendored files, and every lookup fails loudly,
// naming what it lacks. No colour or font literal appears here: npm run verify scans this file too.
import { describe, expect, it } from "vitest";
import { demoFile, demoImage } from "@/components/ds-preview/demo/assets";
import { demo } from "@/components/ds-preview/demo/data";
import { demoFacetConfig, demoFacetValues } from "@/components/ds-preview/demo/facets";
import { demoSearchIndex } from "@/components/ds-preview/demo/search";
import { CONTENT_WORDS, contentWord, interfaceWord, registeredText } from "@/components/ds-preview/demo/words";
import { foldSearchText } from "@/components/ui/Search/search-text";
import { siteSearchIndex } from "../components/search/system-search.ts";
import { assetForUrl } from "./assets.ts";
import { afoiDeli, LANGS, systemWord } from "./component-parity.ts";

/** A copy made here of a value made in the bundle's jsdom window, so that the two compare as plain data. */
function asPlainData(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value)) as unknown;
}

/** The vendored file an image address shows, by its manifest id, or null for none. */
function fileOf(address: string | null): string | null {
  return address === null ? null : (assetForUrl(address)?.id ?? `unknown: ${address}`);
}

const JOURNAL = (demo.collections[0].downloads ?? []).find((download) => download.status === "available")?.url ?? "";
const PHOTO = demo.collections[0].media.hero?.src ?? "";

describe.each(LANGS)("the demo's views in %s", (lang) => {
  it("offer the demo listing's facets exactly as facetConfig gives them", () => {
    expect(demoFacetConfig(lang)).toEqual(asPlainData(afoiDeli.facetConfig(lang)));
  });

  it("give each demo collection the values facetsFor gives it", () => {
    for (const collection of demo.collections) {
      expect(demoFacetValues(collection)).toEqual(asPlainData(afoiDeli.facetsFor(collection)));
    }
  });

  it("find what the original design package's index finds on the site's groups: same entries, order, words and thumbnails", () => {
    const site = demoSearchIndex(lang);
    const system = siteSearchIndex(lang);
    expect(site.map(({ kind, name, meta, href }) => ({ kind, name, meta, href }))).toEqual(
      system.map(({ kind, name, meta, href }) => ({ kind, name, meta, href })),
    );
    expect(site.map((entry) => fileOf(entry.image))).toEqual(system.map((entry) => fileOf(entry.image)));
    expect(site.map((entry) => foldSearchText(entry.extra))).toEqual(system.map((entry) => foldSearchText(entry.extra)));
  });

  it("show the original design package's own word for every word kept as content", () => {
    for (const key of Object.keys(CONTENT_WORDS) as (keyof typeof CONTENT_WORDS)[]) {
      expect(contentWord(lang, key)).toBe(systemWord(lang, key));
    }
  });
});

describe("the demo's files", () => {
  it("give an image as the vendored file a static import serves, with its size, positioned when asked", () => {
    const view = demoImage(PHOTO, "[test] alt", "50% 60%");
    expect(fileOf(view?.src ?? null)).toBe(assetForUrl(PHOTO)?.id);
    expect(view).toMatchObject({ alt: "[test] alt", position: "50% 60%", width: expect.any(Number), height: expect.any(Number) });
    expect(demoImage(PHOTO, "")).not.toHaveProperty("position");
    expect(demoImage("", "[test] alt")).toBeNull();
  });

  it("give a document its served address, and a document on request none", () => {
    expect(demoFile(JOURNAL)).toMatch(/kronos-kore-and-more-journal-2026\.pdf$/);
    expect(demoFile("")).toBe("");
  });

  it("refuse an address that is not one of the demo's, or names the other kind of file", () => {
    expect(() => demoImage(`/_blob/${"0".repeat(32)}`, "")).toThrow(`/_blob/${"0".repeat(32)}`);
    expect(() => demoImage("/media/[test].webp", "")).toThrow("/media/[test].webp");
    expect(() => demoImage(JOURNAL, "")).toThrow(JOURNAL);
    expect(() => demoFile(PHOTO)).toThrow(PHOTO);
  });
});

describe("the demo's words", () => {
  it("read interface words from messages by their dotted key, and refuse a key messages lack", () => {
    expect(interfaceWord("el", "facets.brand")).toBe(systemWord("el", "facets.brand"));
    expect(() => interfaceWord("en", "[test].missing")).toThrow("ds.[test].missing");
  });

  it("read a template string's text as the register records it, its placeholders filled", () => {
    expect(registeredText("template:footer:line", "el", { since: "1986" })).toContain("1986");
    expect(() => registeredText("template:[test]:missing", "el")).toThrow("template:[test]:missing");
  });
});
