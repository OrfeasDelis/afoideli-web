// @vitest-environment jsdom
// /collections/<slug> (round 13, task B; SITE_PLAN.md 4.4 step 6: "a test adds one JSON file and gets a new page with no
// code change"): the route builds a page for every collection record the content layer serves and every demo
// collection, renders each through the one template, redirects a record whose page stands elsewhere and answers Not
// found for any other slug. The content layer reads the test fixtures plus one new record, through the memory adapter,
// as tests/content/index.test.ts does; notFound and permanentRedirect throw as Next.js's do.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const navigation = vi.hoisted(() => ({
  notFound: vi.fn((): never => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  }),
  permanentRedirect: vi.fn((to: string): never => {
    throw new Error(`NEXT_REDIRECT;${to}`);
  }),
  // The enquiry form reads the page's address (components/ds/EnquiryForm/page-path.ts); outside a router there is none.
  usePathname: (): string | null => null,
}));
vi.mock("next/navigation", () => navigation);
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn() }));
vi.mock("@/lib/content/sources/json", async () => {
  const { createMemorySource } = await import("@/lib/content/sources/memory");
  const { contentFiles, withFile } = await import("../content/fixtures");
  const files = contentFiles();
  const template = files["collections/brand-b-collection-1.json"] as Readonly<Record<string, unknown>>;
  // One new record, as an importer would write it: a new slug (its brand's slug first), a name, a category; no code names it.
  const record = { ...template, id: "brand-b-new-collection", slug: "brand-b-new-collection", name: "[PLACEHOLDER] New Collection", category: "tiles" };
  return { createJsonSource: () => createMemorySource(withFile(files, "collections/brand-b-new-collection.json", record)) };
});

import CollectionRoute, { generateMetadata, generateStaticParams } from "@/app/[locale]/(site)/collections/[collection]/page";
import { collectionElsewhere } from "@/components/prototype/collection-pages";
import { renderClient } from "../behaviour/render-client.tsx";

/** The section nav watches the sections with an IntersectionObserver, which jsdom lacks. */
class QuietObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
vi.stubGlobal("IntersectionObserver", QuietObserver);

afterEach(cleanup);

const params = (collection: string) => ({ params: Promise.resolve({ locale: "el", collection }) });

describe("the collection route", () => {
  it("builds a page for every served collection record and every demo collection, the new record among them", async () => {
    const slugs = (await generateStaticParams()).map((entry) => entry.collection);

    expect(slugs).toEqual([
      "pierre-vive",
      "sensiterre",
      "brand-a-collection-1",
      "brand-b-collection-1",
      "brand-b-new-collection",
      // The addresses whose page stands elsewhere are built too, so that each answers with its redirect.
      "kore",
      "giant",
      "crush",
    ]);
  });

  it("renders the new record through the one template, titled by its name", async () => {
    const page = (await CollectionRoute(params("brand-b-new-collection"))) as ReactElement;
    const { container } = renderClient(page);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("[PLACEHOLDER] New Collection");
    expect(container.querySelector("main.fb-collection")).not.toBeNull();
    expect(container.querySelector("#enquiry")).not.toBeNull();
    // Its category, read from the record, places it under Πλακάκια in the trail.
    expect([...container.querySelectorAll(".crumb a")].map((link) => link.textContent)).toEqual(["Αρχική", "Πλακάκια"]);
    // A tab's title never carries the placeholder marker (round 11).
    expect((await generateMetadata(params("brand-b-new-collection"))).title).toBe("New Collection");
  });

  it("gives a tiles page the other tile collections, read from the records and the demo dataset, its own left out", async () => {
    const page = (await CollectionRoute(params("sensiterre"))) as ReactElement;
    const { container } = renderClient(page);
    const hrefs = [...container.querySelectorAll("#similar .ad-card__name a")].map((link) => link.getAttribute("href"));

    expect(container.querySelector("main.fb-collection--tile")).not.toBeNull();
    expect(hrefs).toEqual(["/collections/pierre-vive", "/collections/brand-a-collection-1", "/collections/brand-b-new-collection"]);
  });

  it("opens a tiles record without a hero photograph on the page's ground", async () => {
    const page = (await CollectionRoute(params("brand-b-new-collection"))) as ReactElement;
    const { container } = renderClient(page);

    expect(container.querySelector(".fb-tile-opener--plain")).not.toBeNull();
    expect(container.querySelector(".fb-tile-opener__media")).toBeNull();
  });

  it("renders a demo collection through the same template", async () => {
    const page = (await CollectionRoute(params("sensiterre"))) as ReactElement;
    const { container } = renderClient(page);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("SensiTerre");
    expect(container.querySelector("main.fb-collection")).not.toBeNull();
  });

  it.each([
    ["kore", "/collections/kronos-kore"],
    ["giant", "/collections/kronos-giant"],
    ["crush", "/collections/kronos-crush"],
  ])("leads the old demo address /collections/%s to its record's page, %s", async (old, address) => {
    await expect(CollectionRoute(params(old))).rejects.toThrow(`NEXT_REDIRECT;${address}`);
  });

  it("leads the old demo address under /en to its record's English page (round 17)", async () => {
    await expect(CollectionRoute({ params: Promise.resolve({ locale: "en", collection: "kore" }) })).rejects.toThrow("NEXT_REDIRECT;/en/collections/kronos-kore");
  });

  it("answers Not found for a slug that names no served collection", async () => {
    await expect(CollectionRoute(params("no-such-collection"))).rejects.toThrow(/404/);
  });

  // Every page is rendered for its request since the hardening of 2026-11-19 (app/[locale]/layout.tsx), and Next.js
  // enforces dynamicParams = false only for routes it prerendered: an unlisted slug reaches the page, whose lookups must
  // not read a property every object has (it led /collections/toString to a redirect to "function toString() …").
  it.each(["toString", "constructor", "__proto__", "hasOwnProperty", "valueOf"])("answers Not found for the slug %s, a name every object has", async (slug) => {
    expect(collectionElsewhere(slug, "el")).toBeUndefined();
    expect(collectionElsewhere(slug, "en")).toBeUndefined();
    await expect(CollectionRoute(params(slug))).rejects.toThrow(/404/);
  });

  it("leads only the old demo addresses elsewhere: Octo X's collection address is its record's own page (round 15 review)", () => {
    expect(collectionElsewhere("zucchetti-octo-x", "el")).toBeUndefined();
    expect(["kore", "giant", "crush"].map((slug) => collectionElsewhere(slug, "el"))).toEqual(["/collections/kronos-kore", "/collections/kronos-giant", "/collections/kronos-crush"]);
    expect(["kore", "giant", "crush"].map((slug) => collectionElsewhere(slug, "en"))).toEqual(["/en/collections/kronos-kore", "/en/collections/kronos-giant", "/en/collections/kronos-crush"]);
  });
});
