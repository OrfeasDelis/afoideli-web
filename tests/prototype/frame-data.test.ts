// CD-01 (wave 8): the frame (components/prototype/Shell.tsx) asks the catalogue for the same two things on every page —
// which sub-categories hold something (the menu, the footer) and the search document's address — and the answer depends on the content
// alone, which is read once per server process. So it is computed once per process and language, not once per page: the
// second page asks the content layer nothing, and gets what the first got.
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const asked = vi.hoisted(() => ({ calls: 0 }));
vi.mock("@/lib/content", async (original) => {
  const actual = await original<typeof import("@/lib/content")>();
  const counted =
    <A extends unknown[], R>(call: (...args: A) => R) =>
    (...args: A): R => {
      asked.calls += 1;
      return call(...args);
    };
  return {
    ...actual,
    listCollections: counted(actual.listCollections),
    getCollection: counted(actual.getCollection),
    listProducts: counted(actual.listProducts),
    getSearchIndex: counted(actual.getSearchIndex),
  };
});

import { subShown } from "@/components/prototype/catalogue-records";
import { frameCatalogue } from "@/components/prototype/frame-data";
import { categoryIds } from "@/components/prototype/nav";
import { siteSearchHref } from "@/components/prototype/site-search";
import { taxonomy } from "@/lib/content/taxonomy";

describe("the frame's catalogue", () => {
  it("asks the content layer on the first page of a language only", async () => {
    const first = await frameCatalogue("el");
    const afterFirst = asked.calls;
    expect(afterFirst).toBeGreaterThan(0);
    expect(await frameCatalogue("el")).toBe(first);
    expect(asked.calls).toBe(afterFirst);
    await frameCatalogue("en");
    expect(asked.calls).toBeGreaterThan(afterFirst);
  });

  it("holds what the menu and the search showed when they were computed for each page", async () => {
    for (const locale of ["el", "en"] as const) {
      const frame = await frameCatalogue(locale);
      const shown = await subShown(locale);
      for (const category of categoryIds()) {
        const subs = taxonomy(locale).find((entry) => entry.id === category)?.subs ?? [];
        for (const sub of subs) expect(frame.shown(category, sub.id), `${category}/${sub.id}`).toBe(shown(category, sub.id));
      }
      expect(frame.searchIndexHref).toBe(await siteSearchHref(locale));
    }
  });
});
