// components/shell/SearchPicks/search-loader.ts: no page carries the search document, so the search fields load it from
// its address once per visit, when the search is first used, and share it: however many fields ask, and however often a
// field is opened again, one request goes out. A failed load is not kept, so the next use asks again; an answer that is
// not the document is refused at the boundary.
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadSearchDocument, loadedSearchDocument } from "@/components/shell/SearchPicks/search-loader";
import { searchDocument } from "@/lib/search/document";

const DOCUMENT = searchDocument([{ kind: "brand", name: "Brand A", meta: "", href: "/brands/brand-a", extra: "" }], []);

const answer = (body: unknown, status = 200): Response => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("loading the search document", () => {
  it("asks once for an address, however many callers ask at once or later, and keeps the document for later readers", async () => {
    const fetch = vi.fn(async () => answer(DOCUMENT));
    vi.stubGlobal("fetch", fetch);
    expect(loadedSearchDocument("/search/index/once")).toBeNull();
    const [first, second] = await Promise.all([loadSearchDocument("/search/index/once"), loadSearchDocument("/search/index/once")]);
    expect(await loadSearchDocument("/search/index/once")).toBe(first);
    expect(second).toBe(first);
    expect(first).toEqual(DOCUMENT);
    expect(loadedSearchDocument("/search/index/once")).toBe(first);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith("/search/index/once", expect.objectContaining({ credentials: "same-origin" }));
  });

  it("asks again after a failure, and refuses an answer that is not the document", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(answer({}, 500))
      .mockResolvedValueOnce(answer({ version: "x", entries: [{ kind: "brand", name: "A", meta: "", href: "https://elsewhere.example/", extra: "" }], synonyms: [] }))
      .mockResolvedValueOnce(answer(DOCUMENT));
    vi.stubGlobal("fetch", fetch);
    await expect(loadSearchDocument("/search/index/retry")).rejects.toThrow();
    await expect(loadSearchDocument("/search/index/retry")).rejects.toThrow();
    expect(loadedSearchDocument("/search/index/retry")).toBeNull();
    expect(await loadSearchDocument("/search/index/retry")).toEqual(DOCUMENT);
    expect(fetch).toHaveBeenCalledTimes(3);
  });
});
