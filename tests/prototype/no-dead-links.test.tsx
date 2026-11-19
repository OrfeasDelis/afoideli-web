// @vitest-environment jsdom
// No link in the body of a prototype page goes to "#" or to the shared «not built yet» page (round 11, task 2): the consent
// line of every enquiry form reads as words, and a «Στη φωτογραφία» row is a link to its collection's page or plain text.
// Since the sheet became the product page (round 14, task E), no page links to the removed draft address either, and every
// link to a product page, from a collection page, a listing, the search index or another product page, leads to a page
// the product route builds.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { demo } from "@/components/ds-preview/demo/data";
import { demoSearchIndex } from "@/components/ds-preview/demo/search";
import { CollectionPage } from "@/components/floor-bath/collection";
import { ProductSheet } from "@/components/floor-bath/product";
import { ContactView } from "@/components/prototype/ContactView";
import { DEMO_COLLECTION_IDS, demoCollectionPage } from "@/components/prototype/demo-collection-view";
import { DEMO_PRODUCT_SLUGS } from "@/components/prototype/demo-product-view";
import { EnquirySection } from "@/components/prototype/EnquirySection";
import { KitchenView } from "@/components/prototype/KitchenView";
import { HREF, modelHref, searchHref } from "@/components/prototype/nav";
import { loadProductPage, productPageSlugs, type ProductPageData } from "@/components/prototype/product-pages";
import { getCollection, listProducts, listSlugs, type ShowroomView } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";

/** The gallery and the configurator's selection bar reach for an IntersectionObserver, which jsdom lacks. */
class QuietObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", QuietObserver);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function productPage(slug: string): Promise<ProductPageData> {
  const page = await loadProductPage(slug);
  if (page === null) throw new Error(`no product page ${slug}`);
  return page;
}

function ProductPageOf({ page }: { readonly page: ProductPageData }): ReactElement {
  return <ProductSheet product={page.view} configurator={page.slots.configurator} />;
}

/** A link's page, without its query and its fragment. */
const pathOf = (href: string): string => href.split(/[?#]/u, 1)[0] ?? "";
/** The product slugs a list of links leads to. */
const productSlugs = (hrefs: readonly (string | null | undefined)[]): string[] =>
  hrefs.flatMap((href) => {
    const path = pathOf(href ?? "");
    return path.startsWith("/products/") ? [path.slice("/products/".length)] : [];
  });

/** Pierre Vive's page: the one collection template, from the demo dataset's adapter. */
function PierreVive(): ReactElement {
  const page = demoCollectionPage("pierre-vive");
  if (page === null) throw new Error("The demo dataset has no Pierre Vive");
  return <CollectionPage collection={page.view} openIssues={page.openIssues} />;
}

const room = (id: string, name: string): ShowroomView =>
  ({ id, name, address: ["Οδός 1"], phones: ["210 1111111"], email: "a@b.gr", maps: "https://maps.example/x", hours: [{ days: "Δευ", time: "9:00" }] }) as unknown as ShowroomView;

const deadLinks = (element: ReactElement): (string | null)[] => {
  const { container } = renderClient(element);
  return [...container.querySelectorAll("a")].map((link) => link.getAttribute("href")).filter((href) => href === "#" || href === "/soon");
};

describe("the consent line", () => {
  it("is plain words with no link in an enquiry section and on the Contact page", () => {
    const section = renderClient(<EnquirySection name="Flow" />).container;
    expect(section.querySelector(".ad-consent a")).toBeNull();
    expect(section.querySelector(".ad-consent")).not.toHaveTextContent("Πολιτική απορρήτου");
    cleanup();
    const contact = renderClient(<ContactView showrooms={[room("peristeri", "Περιστέρι"), room("kolonaki", "Κολωνάκι")]} company={{ email: "a@b.gr", web: "example.gr" }} />).container;
    expect(contact.querySelector(".ad-consent a")).toBeNull();
  });
});

describe("the «Στη φωτογραφία» rows", () => {
  it("lead a colour of Pierre Vive to the range of the collection page it stands on", () => {
    const { container } = renderClient(<PierreVive />);
    // The tile layout (round 15) shows the editorial and its photograph in the about split.
    const editorial = [...container.querySelectorAll("#about .ad-shown a")].map((link) => link.getAttribute("href"));
    expect(editorial).toEqual(["#range", "#range"]);
    expect(container.querySelector("#range")).not.toBeNull();
  });

  it("have no dead link on the collection page, the kitchen page and the Highline page", async () => {
    expect(deadLinks(<PierreVive />)).toEqual([]);
    cleanup();
    expect(deadLinks(<KitchenView />)).toEqual([]);
    cleanup();
    expect(deadLinks(<ProductPageOf page={await productPage("dave-cabinet-highline")} />)).toEqual([]);
  });

  it("link the kitchen's rows to the collection page and leave rows without a collection as text", () => {
    const { container } = renderClient(<KitchenView />);
    const rows = container.querySelectorAll(".ad-shown li");
    expect(rows.length).toBe(demo.kitchen.shown.length);
    for (const row of rows) {
      const link = row.querySelector("a");
      if (link !== null) expect(link.getAttribute("href")).toBe("/collections/pierre-vive");
    }
  });
});

describe("the product pages", () => {
  /** Every demo product, Octo X, and one record product of each brand with records. */
  const SHOWN = [...DEMO_PRODUCT_SLUGS, "zucchetti-octo-x", "fantini-nostromo-24028436", "ceramica-cielo-itaca-oval-washbasin", "zucchetti-zox564"];

  it.each(SHOWN)("%s links to no removed address, to no \"#\" and to no unbuilt page, and every product it links to is built", async (slug) => {
    const built = new Set(await productPageSlugs());
    const { container } = renderClient(<ProductPageOf page={await productPage(slug)} />);
    const hrefs = [...container.querySelectorAll("a")].map((link) => link.getAttribute("href"));

    expect(hrefs.filter((href) => href === "#" || href === HREF.soon || href?.startsWith("/draft/"))).toEqual([]);
    expect(productSlugs(hrefs).filter((target) => !built.has(target))).toEqual([]);
  });

  it("is built for every product a collection page, a listing, the search index or a model link leads to", async () => {
    const built = new Set(await productPageSlugs());
    const collections = await Promise.all((await listSlugs("collection")).map((slug) => getCollection("el", slug)));
    const hrefs = [
      ...(await listProducts("el")).items.map((card) => card.href),
      ...collections.flatMap((view) => view?.products.items.map((card) => card.href) ?? []),
      ...DEMO_COLLECTION_IDS.flatMap((id) => demoCollectionPage(id)?.view.products.items.map((card) => card.href) ?? []),
      ...demoSearchIndex("el").map((entry) => searchHref(entry.name)),
      ...["highline", "backwall", "flow"].map(modelHref),
      HREF.octoX,
    ];
    const targets = productSlugs(hrefs);

    expect(targets.length).toBeGreaterThan(DEMO_PRODUCT_SLUGS.length);
    expect(targets.filter((target) => !built.has(target))).toEqual([]);
  });
});
