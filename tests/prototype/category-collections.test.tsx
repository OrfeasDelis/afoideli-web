// @vitest-environment jsdom
// Round 18: every category page lists the collection records of its category, read from the content layer, so a record
// the agent API publishes joins its category's page with no code. Before, only Πλακάκια read the records: Μπαταρίες,
// Είδη υγιεινής and Κουζίνες named their collections in code, and a category with no listing of its own said it had
// nothing whatever its records held. The content layer reads the test fixtures plus three new records through the
// memory adapter, as tests/prototype/collection-routing.test.tsx does. Merged into round 17, whose listings stand: a
// category's collections are read by categoryCollections (catalogue-records.ts) in the content layer's order, and a
// category with no view of its own is RecordsCategoryView (CategoryViews.tsx); round 18's lead option went with its module.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/content/sources/json", async () => {
  const { createMemorySource } = await import("@/lib/content/sources/memory");
  const { contentFiles, withFile } = await import("../content/fixtures");
  const template = contentFiles()["collections/brand-b-collection-1.json"] as Readonly<Record<string, unknown>>;
  // New records, as an importer or the agent API would write them: a slug, a name, a category; no code names them.
  const added = [
    ["brand-b-mirror", "mirrors"],
    ["brand-b-tap", "taps"],
    ["brand-b-basin", "sanitary"],
  ] as const;
  // The fixtures' taxonomy holds tiles only; the site's own names all eleven categories.
  const { readFileSync } = await import("node:fs");
  const { join } = await import("node:path");
  const taxonomy: unknown = JSON.parse(readFileSync(join(process.cwd(), "content", "taxonomy", "categories.json"), "utf8"));
  const files = added.reduce(
    (all, [slug, category]) => withFile(all, `collections/${slug}.json`, { ...template, id: slug, slug, name: `[PLACEHOLDER] ${slug}`, category, sub: null }),
    withFile(contentFiles(), "taxonomy/categories.json", taxonomy),
  );
  return { createJsonSource: () => createMemorySource(files) };
});

import { categoryCollections } from "@/components/prototype/catalogue-records";
import { RecordsCategoryView } from "@/components/prototype/CategoryViews";
import { SanitaryListing } from "@/components/prototype/SanitaryListing";
import { TapsListing } from "@/components/prototype/TapsListing";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

/** Renders the category page: its frame is an async component, resolved here as the server would (tests/prototype/category-photos.test.ts). */
async function renderCategory(id: string): Promise<ReturnType<typeof renderClient>> {
  const element = (await RecordsCategoryView({ id, locale: "el" })) as ReactElement<Record<string, unknown>>;
  const frame = element.type as (props: Record<string, unknown>) => Promise<ReactElement>;
  return renderClient(await frame(element.props));
}

/** The hrefs of the cards of a category's collections, drawn as the listings draw them. */
async function hrefsOf(category: string): Promise<readonly string[]> {
  const cards = (await categoryCollections(category, "el")).map(({ view, card }) => <div key={view.id}>{card(false)}</div>);
  const { container } = renderClient(<div>{cards}</div>);
  return [...container.querySelectorAll(".ad-card__name a")].map((link) => link.getAttribute("href") ?? "");
}

describe("categoryCollections", () => {
  it("draws a card for each collection record of the category, at the record's own page", async () => {
    expect(await hrefsOf("mirrors")).toEqual(["/collections/brand-b-mirror"]);
    expect(await hrefsOf("taps")).toEqual(["/collections/brand-b-tap"]);
  });

  it("draws none for a category no record names", async () => {
    expect(await categoryCollections("radiators", "el")).toEqual([]);
  });
});

describe("a category page with no listing of its own", () => {
  it("lists the category's collection records, and no longer says nothing is listed", async () => {
    const { container } = await renderCategory("mirrors");

    expect([...container.querySelectorAll(".ad-grid--collections .ad-card__name a")].map((link) => link.getAttribute("href"))).toEqual(["/collections/brand-b-mirror"]);
    expect(container).toHaveTextContent("1 συλλογή");
    expect(container).not.toHaveTextContent("δεν έχουν καταχωριστεί ακόμη");
  });

  it("keeps its honest empty state while no record names the category", async () => {
    const { container } = await renderCategory("radiators");

    expect(container.querySelector(".ad-grid--collections")).toBeNull();
    expect(container).toHaveTextContent("δεν έχουν καταχωριστεί ακόμη");
  });
});

describe("the listings that used to name their collections in code", () => {
  it("Μπαταρίες shows the taps records the content layer serves, and counts them", async () => {
    const listing = await TapsListing({ locale: "el" });
    if (listing === null) throw new Error("the taps listing holds nothing");
    const { container } = renderClient(listing);
    const row = container.querySelector('section[aria-labelledby="taps-collections"]');

    expect([...(row?.querySelectorAll(".ad-card__name a") ?? [])].map((link) => link.getAttribute("href"))).toEqual(["/collections/brand-b-tap"]);
    expect(row).toHaveTextContent("1 συλλογή");
  });

  it("Είδη υγιεινής shows the sanitary records the content layer serves, and counts them", async () => {
    const listing = await SanitaryListing({ locale: "el" });
    if (listing === null) throw new Error("the sanitary listing holds nothing");
    const { container } = renderClient(listing);
    const row = container.querySelector('section[aria-labelledby="sanitary-collections"]');

    expect([...(row?.querySelectorAll(".ad-card__name a") ?? [])].map((link) => link.getAttribute("href"))).toEqual(["/collections/brand-b-basin"]);
    expect(row).toHaveTextContent("1 συλλογή");
  });
});
