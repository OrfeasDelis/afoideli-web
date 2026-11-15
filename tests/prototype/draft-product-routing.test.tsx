// @vitest-environment jsdom
// /draft/products/<slug> (round 13, task C): the draft of an alternative product page layout stands at its own address
// beside the product's current page. The route builds a page for every product the content layer lists, renders each
// through the one sheet, leads a kitchen composition to its place on its collection page as the current route does, and
// answers Not found for any other slug. The content layer reads the test fixtures plus one kitchen record, through the
// memory adapter, as tests/prototype/collection-routing.test.tsx does; notFound and permanentRedirect throw as Next.js's do.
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
  return { createJsonSource: () => createMemorySource(withFile(withKitchens, "products/brand-b-kitchen-1.json", kitchen)) };
});

import DraftRoute, { generateMetadata, generateStaticParams } from "@/app/[locale]/(site)/draft/products/[product]/page";
import { draftTitle } from "@/components/prototype/page-titles";
import { listSlugs } from "@/lib/content";
import { draftProductPath } from "@/lib/content/routes";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

const params = (product: string) => ({ params: Promise.resolve({ locale: "el", product }) });

describe("the draft product address", () => {
  it("is built by routes.ts, beside the product's own address", () => {
    expect(draftProductPath("brand-a-product-1", "el")).toBe("/draft/products/brand-a-product-1");
    expect(draftProductPath("brand-a-product-1", "en")).toBe("/en/draft/products/brand-a-product-1");
    expect(() => draftProductPath("Not a slug", "el")).toThrow(RangeError);
  });

  it("titles the tab with the product's name, marked as the draft and never with the placeholder marker", () => {
    expect(draftTitle("ZOX564")).toBe("ZOX564 (πρόχειρο)");
    expect(draftTitle("[PLACEHOLDER] Product A1")).toBe("Product A1 (πρόχειρο)");
    expect(draftTitle("[PLACEHOLDER]")).toBeUndefined();
  });
});

describe("the draft product route", () => {
  it("builds a page for every product the content layer lists", async () => {
    const slugs = (await generateStaticParams()).map((entry) => entry.product);

    expect(slugs).toEqual([...(await listSlugs("product"))]);
    expect(slugs).toContain("brand-a-product-1");
  });

  it("renders a known product through the one sheet, titled as the draft", async () => {
    const page = (await DraftRoute(params("brand-a-product-1"))) as ReactElement;
    const { container } = renderClient(page);

    expect(container.querySelector("main.fb-product")).not.toBeNull();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Product A1");
    expect(screen.getByRole("link", { name: "Δείτε την τρέχουσα σελίδα" })).toHaveAttribute("href", "/products/brand-a-product-1");
    expect((await generateMetadata(params("brand-a-product-1"))).title).toBe("Product A1 (πρόχειρο)");
  });

  it("answers Not found for a slug that names no served product", async () => {
    await expect(DraftRoute(params("no-such-product"))).rejects.toThrow(/404/);
  });

  it("leads a kitchen composition to its place on its collection page, as the current page does, with a temporary redirect", async () => {
    // Temporary, since the draft address goes when the owner has chosen: a browser never keeps it.
    await expect(DraftRoute(params("brand-b-kitchen-1"))).rejects.toThrow(/^NEXT_REDIRECT;\/collections\/scavolini-poetica#brand-b-kitchen-1$/u);
  });
});
