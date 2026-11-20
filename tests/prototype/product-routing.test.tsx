// @vitest-environment jsdom
// /products/<slug> (round 14, task E): the sheet is the product page for every product. The route builds a page for every
// product record the content layer lists, every demo product and Octo X, renders each through the one sheet (Octo X with
// its configurator in the sheet's slot), leads a kitchen composition to its place on its collection page, and answers Not
// found for any other slug. The draft address and its route are gone. The content layer reads the test fixtures plus one
// kitchen record, through the memory adapter, as tests/prototype/collection-routing.test.tsx does; notFound and
// permanentRedirect throw as Next.js's do.
import "@testing-library/jest-dom/vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { cleanup, screen, within } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const navigation = vi.hoisted(() => ({
  notFound: vi.fn((): never => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  }),
  permanentRedirect: vi.fn((to: string): never => {
    throw new Error(`NEXT_REDIRECT;permanent;${to}`);
  }),
  redirect: vi.fn((to: string): never => {
    throw new Error(`NEXT_REDIRECT;${to}`);
  }),
}));
vi.mock("next/navigation", () => navigation);
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn() }));
vi.mock("@/lib/content/sources/json", async () => {
  const { createMemorySource } = await import("@/lib/content/sources/memory");
  const { contentFiles, withFile } = await import("../content/fixtures");
  const files = contentFiles();
  const taxonomy = files["taxonomy/categories.json"] as readonly unknown[];
  const template = files["products/brand-a-product-2.json"] as Readonly<Record<string, unknown>>;
  // A kitchen composition, as the importer writes Poetica's: a product record of the kitchens category.
  const kitchen = { ...template, id: "brand-b-kitchen-1", slug: "brand-b-kitchen-1", brand: "brand-b", category: "kitchens" };
  const withKitchens = withFile(files, "taxonomy/categories.json", [...taxonomy, { id: "kitchens", label: { el: "Κουζίνες", en: "Kitchens" }, subs: [] }]);
  // Octo X's configurator page stands on its collection record (round 17: none while the record is not served).
  const collection = files["collections/brand-a-collection-1.json"] as Readonly<Record<string, unknown>>;
  const brand = files["brands/brand-a.json"] as Readonly<Record<string, unknown>>;
  const octo = { ...collection, id: "zucchetti-octo-x", slug: "zucchetti-octo-x", brand: "zucchetti", name: "Octo X" };
  const withZucchetti = withFile(withKitchens, "brands/zucchetti.json", { ...brand, id: "zucchetti", slug: "zucchetti", name: "Zucchetti" });
  const withOcto = withFile(withZucchetti, "collections/zucchetti-octo-x.json", octo);
  return { createJsonSource: () => createMemorySource(withFile(withOcto, "products/brand-b-kitchen-1.json", kitchen)) };
});

import ProductRoute, { generateMetadata, generateStaticParams } from "@/app/[locale]/(site)/products/[product]/page";
import { DEMO_PRODUCT_SLUGS } from "@/components/prototype/demo-product-view";
import * as routes from "@/lib/content/routes";
import { listSlugs } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";

/** The configurator's selection bar watches the page with an IntersectionObserver, which jsdom lacks. */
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

const params = (product: string) => ({ params: Promise.resolve({ locale: "el", product }) });

async function renderRoute(product: string): Promise<HTMLElement> {
  const page = (await ProductRoute(params(product))) as ReactElement;
  return renderClient(page).container;
}

/** The sheet, once: its main, one h1 naming the product, and no line about another layout. */
function expectSheet(container: HTMLElement, name: string): void {
  expect(container.querySelector("main.fb-product")).not.toBeNull();
  expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(name);
  expect(container.querySelector("[data-block=review]")).toBeNull();
  expect([...container.querySelectorAll("a")].map((link) => link.getAttribute("href")).filter((href) => href?.startsWith("/draft/"))).toEqual([]);
}

describe("the product route", () => {
  it("builds a page for every demo product, Octo X and every product the content layer lists, each once", async () => {
    const slugs = (await generateStaticParams()).map((entry) => entry.product);

    expect(slugs).toEqual([...DEMO_PRODUCT_SLUGS, "zucchetti-octo-x", ...(await listSlugs("product"))]);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs).toContain("brand-a-product-1");
  });

  it("renders a product record through the one sheet, titled by its name alone", async () => {
    const container = await renderRoute("brand-a-product-1");

    expectSheet(container, "Product A1");
    expect((await generateMetadata(params("brand-a-product-1"))).title).toBe("Product A1");
  });

  it.each([
    ["a furniture model", "dave-cabinet-highline", "Dave Cabinet Highline"],
    ["a thin model", "flow", "Flow"],
    ["a thin model of a programme", "dave-cabinet-backwall", "Dave Cabinet Backwall"],
    ["a decor", "pierre-vive-vestige", "Vestige"],
  ])("renders %s of the demo dataset through the same sheet: %s", async (_, slug, name) => {
    const container = await renderRoute(slug);

    expectSheet(container, name);
    expect((await generateMetadata(params(slug))).title).toBe(name);
  });

  it("renders Octo X through the sheet, its configurator in the sheet's slot after the photograph and facts", async () => {
    const container = await renderRoute("zucchetti-octo-x");
    const configurator = container.querySelector("#configurator") as HTMLElement;

    expectSheet(container, "Octo X");
    expect(within(configurator).getByRole("heading", { level: 2, name: "Επιλέξτε μοντέλο και φινίρισμα" })).toBeInTheDocument();
    expect(configurator.querySelector(".site-config")).not.toBeNull();
    expect(container.querySelector(".fb-product-sheet")?.compareDocumentPosition(configurator)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect((await generateMetadata(params("zucchetti-octo-x"))).title).toBe("Octo X");
  });

  it("answers Not found for a slug that names no product", async () => {
    await expect(ProductRoute(params("no-such-product"))).rejects.toThrow(/404/);
  });

  it("leads a kitchen composition to its place on its collection page, with a permanent redirect", async () => {
    await expect(ProductRoute(params("brand-b-kitchen-1"))).rejects.toThrow(/^NEXT_REDIRECT;permanent;\/collections\/scavolini-poetica#brand-b-kitchen-1$/u);
  });
});

describe("the draft product address", () => {
  it("is gone: no route serves it and routes.ts no longer builds it", () => {
    const site = join(process.cwd(), "app", "[locale]", "(site)");

    expect(existsSync(join(site, "draft"))).toBe(false);
    expect("draftProductPath" in routes).toBe(false);
    // Octo X's own route is folded into /products/<slug>: one route serves every product page.
    expect(existsSync(join(site, "products", "zucchetti-octo-x"))).toBe(false);
  });
});
