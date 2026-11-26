// @vitest-environment jsdom
// Octo X's address as a product: the route leads it to the configurator on its collection page, where the configurator
// stands by the owner's decision, only while the collection record is served (tests/pages/product-routing.test.tsx);
// with no such record the address is Not found, as the collection page is, and it has no metadata of its own. The route
// builds no product sheet for it. The slug is the one the configurator's data names, so no record is named here. The
// content layer reads the test fixtures, which hold no Octo X record, through the memory adapter; notFound and
// permanentRedirect throw as Next.js's do.
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const navigation = vi.hoisted(() => ({
  notFound: vi.fn((): never => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  }),
  permanentRedirect: vi.fn((to: string): never => {
    throw new Error(`NEXT_REDIRECT;permanent;${to}`);
  }),
  usePathname: (): string | null => null,
}));
vi.mock("next/navigation", () => navigation);
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn() }));
vi.mock("@/lib/content/sources/json", async () => {
  const { createMemorySource } = await import("@/lib/content/sources/memory");
  const { contentFiles } = await import("../content/fixtures");
  return { createJsonSource: () => createMemorySource(contentFiles()) };
});

import ProductRoute, { generateMetadata, generateStaticParams } from "@/app/[locale]/(site)/products/[product]/page";
import { OCTO_X_COLLECTION } from "@/components/pages/configurator/octo-x-data";
import { loadProductPage } from "@/components/pages/product-pages";
import { getCollection } from "@/lib/content";

const params = (product: string, locale: "el" | "en" = "el") => ({ params: Promise.resolve({ locale, product }) });

describe("Octo X's old product address while its collection is not served", () => {
  it("is one of the slugs the route knows, and the fixtures serve no such collection", async () => {
    expect((await generateStaticParams()).map((entry) => entry.product)).toContain(OCTO_X_COLLECTION);
    expect(await getCollection("el", OCTO_X_COLLECTION)).toBeNull();
  });

  it.each(["el", "en"] as const)("answers Not found, with no redirect and no metadata of its own (%s)", async (locale) => {
    navigation.permanentRedirect.mockClear();
    await expect(ProductRoute(params(OCTO_X_COLLECTION, locale))).rejects.toThrow(/404/u);
    expect(navigation.permanentRedirect).not.toHaveBeenCalled();
    expect(await generateMetadata(params(OCTO_X_COLLECTION, locale))).toEqual({});
  });

  it("has no product sheet: no product page is built for it", async () => {
    expect(await loadProductPage(OCTO_X_COLLECTION, "el")).toBeNull();
  });
});
