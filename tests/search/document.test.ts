// lib/search/document.ts: the search list travels with no page, since it grows with every record and every page view
// would carry it. It is one document per language, loaded once when the search is first opened, from an address that
// names its version, so that it can be kept by the browser for as long as the content does not change. The browser
// reads it as untrusted input: anything that is not the document's shape is refused.
import { describe, expect, it } from "vitest";
import { parseSearchDocument, searchDocument, type SearchEntry } from "@/lib/search/document";

const ENTRIES: readonly SearchEntry[] = [
  { kind: "brand", name: "Brand A", meta: "", href: "/brands/brand-a", extra: "" },
  { kind: "collection", name: "Collection 1", meta: "Brand A", href: "/collections/collection-1", extra: "πέτρα" },
  { kind: "product", name: "P-100", meta: "Brand A · Νιπτήρας", href: "/products/p-100", extra: "Collection 1" },
];

describe("the search document", () => {
  it("names its version by its content: the same entries give the same version, other entries another", () => {
    const document = searchDocument(ENTRIES, []);
    expect(document.version).toMatch(/^[0-9a-f]{16}$/u);
    expect(searchDocument(ENTRIES, []).version).toBe(document.version);
    expect(searchDocument(ENTRIES.slice(1), []).version).not.toBe(document.version);
    expect(searchDocument(ENTRIES, [["βρύση", "μπαταρία"]]).version).not.toBe(document.version);
  });

  it("holds each entry's kind, name, line, page and extra words, and nothing else", () => {
    const withImage = ENTRIES.map((entry) => ({ ...entry, image: "/media/a.webp" }));
    expect(searchDocument(withImage, []).entries).toEqual(ENTRIES);
  });

  it("reads back what it wrote, and refuses anything else", () => {
    const document = searchDocument(ENTRIES, [["βρύση", "μπαταρία"]]);
    expect(parseSearchDocument(JSON.parse(JSON.stringify(document)))).toEqual(document);
    expect(parseSearchDocument(null)).toBeNull();
    expect(parseSearchDocument({ ...document, version: 7 })).toBeNull();
    expect(parseSearchDocument({ ...document, entries: [{ ...ENTRIES[0], kind: "page" }] })).toBeNull();
    expect(parseSearchDocument({ ...document, entries: [{ ...ENTRIES[0], href: "https://elsewhere.example/" }] })).toBeNull();
    expect(parseSearchDocument({ ...document, entries: [{ ...ENTRIES[0], href: "//elsewhere.example/" }] })).toBeNull();
    expect(parseSearchDocument({ ...document, entries: [{ ...ENTRIES[0], name: 3 }] })).toBeNull();
    expect(parseSearchDocument({ ...document, synonyms: [["μόνη"]] })).toBeNull();
  });
});
