// @vitest-environment jsdom
// The three sample pages in the review stage (round 17, wave 6): the owner takes Highline, Backwall and Flow off at launch
// (his answer of 2026-11-22), which the production stage does (tests/prototype/sample-pages-production.test.tsx). Until
// then, in the review stage he is looking at, they stay as they are: their pages answer in both languages, their cards
// stand on the furniture and sanitary listings, the search finds them, and the served pages count them; the sitemap stays
// empty, as every review sitemap is. Since wave 8 (CN-04, CN-07) Home's furniture tile shows a record's photograph, not
// Highline's vanity.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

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
  usePathname: (): string | null => null,
}));
vi.mock("next/navigation", () => navigation);
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn(), getTranslations: vi.fn() }));

import ProductRoute from "@/app/[locale]/(site)/products/[product]/page";
import sitemap from "@/app/sitemap";
import { categoryEntries } from "@/components/prototype/categories";
import { CategoryView } from "@/components/prototype/CategoryViews";
import { demoCategoryPhoto, demoSearchEntries, demoShown } from "@/components/prototype/demo-catalogue";
import { productPageSlugs } from "@/components/prototype/product-pages";
import { mergeSearchIndex } from "@/components/prototype/search-index";
import { servedPagePaths } from "@/components/prototype/site-pages";
import { getSearchIndex, getStage } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";

const LOCALES = ["el", "en"] as const;
const SAMPLES = [
  { slug: "dave-cabinet-highline", name: "Dave Cabinet Highline", category: "furniture" },
  { slug: "dave-cabinet-backwall", name: "Dave Cabinet Backwall", category: "furniture" },
  { slug: "flow", name: "Flow", category: "sanitary" },
] as const;

const prefix = (locale: "el" | "en"): string => (locale === "el" ? "" : "/en");
const params = <T extends Record<string, string>>(values: T) => ({ params: Promise.resolve(values) });

beforeAll(() => {
  vi.stubGlobal("IntersectionObserver", class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  });
});
afterEach(cleanup);

/** A route's page, rendered (a view that is an async server component called first). */
async function route(page: Promise<unknown>, locale: "el" | "en"): Promise<HTMLElement> {
  const element = (await page) as ReactElement<Record<string, unknown>>;
  const type = element.type as unknown;
  const resolved = typeof type === "function" && type.constructor.name === "AsyncFunction" ? ((await (type as (props: unknown) => Promise<ReactElement>)(element.props)) as ReactElement) : element;
  return renderClient(resolved, { locale }).container;
}

/** A category's page, its frame an async server component rendered by calling it. */
async function category(id: string, locale: "el" | "en"): Promise<HTMLElement> {
  const element = (await CategoryView({ id, locale })) as ReactElement<Record<string, unknown>>;
  const frame = element.type as (props: Record<string, unknown>) => Promise<ReactElement>;
  return renderClient(await frame(element.props), { locale }).container;
}

const hrefs = (container: HTMLElement): readonly string[] => [...container.querySelectorAll("a")].map((link) => link.getAttribute("href") ?? "");

describe("the three sample pages in the review stage", () => {
  it("runs the review stage, with the demo on", () => {
    expect(getStage()).toBe("review");
    expect(demoShown()).toBe(true);
  });

  it("serves each sample's page in both languages, titled by its name", async () => {
    expect(await productPageSlugs()).toEqual(expect.arrayContaining(SAMPLES.map((sample) => sample.slug)));
    for (const locale of LOCALES) {
      for (const sample of SAMPLES) expect((await route(ProductRoute(params({ locale, product: sample.slug })), locale)).querySelector("h1")).toHaveTextContent(sample.name);
      cleanup();
    }
  });

  it("stands each sample's card on its category's listing, linking its page", async () => {
    for (const locale of LOCALES) {
      for (const id of ["furniture", "sanitary"]) {
        const page = await category(id, locale);
        for (const sample of SAMPLES.filter((candidate) => candidate.category === id)) expect(hrefs(page), sample.slug).toContain(`${prefix(locale)}/products/${sample.slug}`);
        cleanup();
      }
    }
  });

  it("finds each sample in the search by its name, at its page", async () => {
    for (const locale of LOCALES) {
      const index = mergeSearchIndex(demoSearchEntries(locale), await getSearchIndex(locale));
      for (const sample of SAMPLES) expect(index.find((entry) => entry.name === sample.name)?.href, sample.name).toBe(`${prefix(locale)}/products/${sample.slug}`);
    }
  });

  it("lends Home no photograph: the furniture's tile shows a record's photograph since wave 8 (CN-04, CN-07)", async () => {
    for (const locale of LOCALES) {
      const image = (await categoryEntries(locale)).find((entry) => entry.id === "furniture")?.image;
      expect(image?.src.startsWith("/media/"), locale).toBe(true);
      expect(image).not.toEqual(demoCategoryPhoto("furniture", locale));
    }
  });

  it("counts the sample pages among the pages served, and lists nothing in the review stage's sitemap", async () => {
    expect(await servedPagePaths()).toEqual(expect.arrayContaining(SAMPLES.map((sample) => `/products/${sample.slug}`)));
    expect(await sitemap()).toEqual([]);
  });
});
