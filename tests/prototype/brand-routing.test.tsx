// @vitest-environment jsdom
// /brands/<slug> (round 18): the route serves a page for every brand record the content layer serves (beside the demo
// dataset's two until round 17, wave 8, when their records' pages replaced them), so a brand an importer or the agent API
// writes has its page with no code; a record's kicker links to
// it, and the Brands index lists it once one of its collections is listed. Before, four brand slugs were named in code
// and any other brand record answered Not found. The content layer reads the test fixtures plus one new collection
// through the memory adapter, as tests/prototype/collection-routing.test.tsx does. Merged into round 17, whose route and
// views stand: the Brands index is round 17's list (S-02, components/prototype/brands.ts), tested in record-reach.test.tsx.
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
  // The enquiry form reads the page's address (components/ui/EnquiryForm/page-path.ts); outside a router there is none.
  usePathname: (): string | null => null,
}));
vi.mock("next/navigation", () => navigation);
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn() }));
vi.mock("@/lib/content/sources/json", async () => {
  const { createMemorySource } = await import("@/lib/content/sources/memory");
  const { contentFiles, withFile } = await import("../content/fixtures");
  const files = contentFiles();
  const template = files["collections/brand-b-collection-1.json"] as Readonly<Record<string, unknown>>;
  const record = { ...template, id: "brand-b-new-collection", slug: "brand-b-new-collection", name: "[PLACEHOLDER] New Collection", category: "tiles" };
  return { createJsonSource: () => createMemorySource(withFile(files, "collections/brand-b-new-collection.json", record)) };
});

import BrandRoute, { generateMetadata, generateStaticParams } from "@/app/[locale]/(site)/brands/[brand]/page";
import CollectionRoute from "@/app/[locale]/(site)/collections/[collection]/page";
import { listSlugs } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";

/** The section nav watches the sections with an IntersectionObserver, which jsdom lacks. */
class QuietObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
vi.stubGlobal("IntersectionObserver", QuietObserver);

afterEach(cleanup);

const params = (brand: string) => ({ params: Promise.resolve({ locale: "el", brand }) });

/** The route returns the brand's view, an async component: resolved here as the server would. */
async function resolved(page: ReactElement): Promise<ReactElement> {
  const view = page.type as (props: unknown) => Promise<ReactElement>;
  return view(page.props);
}

describe("the brand route", () => {
  it("builds a page for every brand record, each once, and for nothing else: no demo brand since round 17, wave 8", async () => {
    const slugs = (await generateStaticParams()).map((entry) => entry.brand);

    // RD-06, CN-07: the demo dataset's two brands have no page of their own any longer; their records' pages stand.
    expect([...slugs].sort()).toEqual([...(await listSlugs("brand"))].sort());
    expect(slugs).toContain("brand-a");
    expect(slugs).toContain("brand-b");
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("renders a brand record no code names, with its collections at their own pages", async () => {
    const page = await resolved((await BrandRoute(params("brand-b"))) as ReactElement);
    const { container } = renderClient(page);
    const hrefs = [...container.querySelectorAll('section[aria-labelledby="brand-collections"] .ad-card__name a')].map((link) => link.getAttribute("href"));

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Brand B");
    expect(hrefs).toContain("/collections/brand-b-new-collection");
    expect(hrefs.every((href) => href !== "/soon" && href !== "#")).toBe(true);
    // A tab's title never carries the placeholder marker (round 11).
    expect(String((await generateMetadata(params("brand-b"))).title)).not.toContain("[PLACEHOLDER]");
  });

  it.each(["no-such-brand", "toString", "constructor", "__proto__"])("answers Not found for %s", async (slug) => {
    await expect(BrandRoute(params(slug))).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
  });
});

describe("a record's kicker", () => {
  it("links the brand to the brand's page, which every brand record now has", async () => {
    const page = (await CollectionRoute({ params: Promise.resolve({ locale: "el", collection: "brand-b-new-collection" }) })) as ReactElement;
    const { container } = renderClient(page);

    expect(container.querySelector('.kicker a[href="/brands/brand-b"]')).not.toBeNull();
  });
});
