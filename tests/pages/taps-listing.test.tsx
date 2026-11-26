// @vitest-environment jsdom
// Μπαταρίες: the collections row holds the collections that have a page (Octo X, Fantini Nostromo and every other taps
// record, Treemme Aurelia among them); a companion series (Helm) has none, so it has no card and no link to the shared
// page, and the count follows the cards. Its products stand in the listing below. The page's listing is ProductListing
// for the category (components/pages/ProductListing.tsx).
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { ProductListing } from "@/components/pages/ProductListing";
import { renderClient } from "../behaviour/render-client.tsx";
import { collectionsCount, recordPages } from "./record-listing";

async function listing(locale: "el" | "en"): Promise<ReturnType<typeof ProductListing> extends Promise<infer T> ? NonNullable<T> : never> {
  const element = await ProductListing({ category: "taps", locale });
  if (element === null) throw new Error("the taps listing holds nothing");
  return element;
}

afterEach(cleanup);

describe("the taps listing", () => {
  it("has one card in the collections row for each collection that has a page, and the count says so", async () => {
    const { container } = renderClient(await listing("el"));

    const row = container.querySelector('section[aria-labelledby="taps-collections"]');

    // Every taps collection record, counted from the records, Aurelia among them.
    const pages = await recordPages({ category: "taps" }, "el");
    expect(row?.querySelectorAll("article")).toHaveLength(pages.length);
    expect(row).toHaveTextContent(collectionsCount(pages.length, "el"));
    for (const page of pages) expect(row?.querySelector(`a[href="${page}"]`), page).not.toBeNull();
    expect(row?.querySelector('a[href="/collections/treemme-aurelia"]')).not.toBeNull();
    expect(row).not.toHaveTextContent("Helm");
    expect(row).not.toHaveTextContent("Sablier");
  });

  it("links to no shared page and no \"#\" anywhere in the listing", async () => {
    const { container } = renderClient(await listing("el"));

    const hrefs = [...container.querySelectorAll("a")].map((link) => link.getAttribute("href"));

    expect(hrefs.filter((href) => href === "#" || href === "/soon")).toEqual([]);
  });

  it("is the same listing in English: the three cards, the count in English and every link to an English page (round 17)", async () => {
    const { container } = renderClient(await listing("en"), { locale: "en" });
    const row = container.querySelector('section[aria-labelledby="taps-collections"]');
    const pages = await recordPages({ category: "taps" }, "en");
    expect(row?.querySelectorAll("article")).toHaveLength(pages.length);
    expect(row).toHaveTextContent(collectionsCount(pages.length, "en"));
    expect(row?.querySelector('a[href="/en/collections/treemme-aurelia"]')).not.toBeNull();
    const hrefs = [...container.querySelectorAll("a")].map((link) => link.getAttribute("href") ?? "");
    expect(hrefs.filter((href) => href.startsWith("/") && href !== "/en" && !/^\/en[/?#]/u.test(href) && !/\.[a-z0-9]{2,5}$/iu.test(href))).toEqual([]);
  });
});
