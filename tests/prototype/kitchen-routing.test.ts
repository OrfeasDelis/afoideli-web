// /kitchens/<slug> (round 17, A-22): Kover Kitchen Outdoor, the demo's kitchen programme, is retired with the sample data
// it was made of. Its address leads, permanently, to the kitchens category in the page's language; a composition's old
// address still leads to its place on its collection page; any other slug is Not found. Nothing links to the old page.
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const navigation = vi.hoisted(() => ({
  notFound: vi.fn((): never => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  }),
  permanentRedirect: vi.fn((to: string): never => {
    throw new Error(`NEXT_REDIRECT;permanent;${to}`);
  }),
}));
vi.mock("next/navigation", () => navigation);
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn() }));

import KitchenRoute, { generateStaticParams } from "@/app/[locale]/(site)/kitchens/[kitchen]/page";
import { mergeSearchIndex } from "@/components/prototype/search-index";
import { searchHref } from "@/components/prototype/demo-addresses";
import { getSearchIndex } from "@/lib/content";

const visit = (locale: string, kitchen: string) => KitchenRoute({ params: Promise.resolve({ locale, kitchen }) });

afterEach(() => {
  navigation.permanentRedirect.mockClear();
});

describe("the retired kitchen page", () => {
  it("leads to the kitchens category, permanently, in each language", async () => {
    await expect(visit("el", "kover-kitchen-outdoor")).rejects.toThrow("NEXT_REDIRECT;permanent;/categories/kitchens");
    await expect(visit("en", "kover-kitchen-outdoor")).rejects.toThrow("NEXT_REDIRECT;permanent;/en/categories/kitchens");
  });

  it("keeps its address among the route's, so the redirect answers it", async () => {
    expect(await generateStaticParams()).toContainEqual({ kitchen: "kover-kitchen-outdoor" });
  });

  it("still leads a composition to its place on Poetica's page, and anything else to Not found", async () => {
    await expect(visit("el", "scavolini-poetica-6")).rejects.toThrow("NEXT_REDIRECT;permanent;/collections/scavolini-poetica#scavolini-poetica-6");
    await expect(visit("en", "no-such-kitchen")).rejects.toThrow(/404/u);
  });

  it("is no search result in either language", async () => {
    for (const locale of ["el", "en"] as const) {
      const index = mergeSearchIndex([], await getSearchIndex(locale));
      expect(index.filter((entry) => entry.href.includes("kover-kitchen-outdoor"))).toEqual([]);
    }
    expect(searchHref("Kover Kitchen Outdoor", "el")).toBeUndefined();
  });
});
