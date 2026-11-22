// @vitest-environment jsdom
// Round 17, wave 8 (RD-06, CN-07; the owner's answer of 2026-11-22: "brand pages and tiles from the real records now; the
// three sample pages stay until launch"): in the review stage the owner looks at, every brand page is its record's page, as
// the production stage serves it. No brand page is drawn from the design system's demo dataset any longer, so the review
// copy shows what launches: the record's name, summary and description, its collections, the products of its records
// alone (never a sample of the demo), and the enquiry. Every expectation is read from the records.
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

import BrandRoute, { generateMetadata } from "@/app/[locale]/(site)/brands/[brand]/page";
import { brandPageSlugs } from "@/components/prototype/brand-pages";
import { pageMeta } from "@/components/prototype/page-titles";
import { getBrand, getStage, listProducts, listSlugs } from "@/lib/content";
import { LOCALES, type Locale } from "@/lib/content/constants";
import { pathFor } from "@/lib/content/routes";
import { renderClient } from "../behaviour/render-client.tsx";

beforeAll(() => {
  vi.stubGlobal("IntersectionObserver", class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  });
});
afterEach(cleanup);

const params = (brand: string, locale: Locale) => ({ params: Promise.resolve({ locale, brand }) });

/**
 * The brand route's page, rendered alone (the page before it removed, so that no id stands twice in the document): its view
 * is an async server component, called first as the server would.
 */
async function brandPage(brand: string, locale: Locale): Promise<HTMLElement> {
  cleanup();
  const element = (await BrandRoute(params(brand, locale))) as ReactElement<Record<string, unknown>>;
  const view = element.type as (props: Record<string, unknown>) => Promise<ReactElement>;
  return renderClient(await view(element.props), { locale }).container;
}

/** Every product page a record of the content layer gives, in a language, with the place a composition stands at. */
async function recordProductPages(locale: Locale): Promise<ReadonlySet<string>> {
  const cards = (await listProducts(locale)).items;
  return new Set(cards.map((card) => pathFor("product", card.slug, locale)));
}

/** The addresses of the product cards on a brand page, without the anchor a composition's card carries. */
const productCardPages = (container: HTMLElement): readonly string[] =>
  [...container.querySelectorAll('section[aria-labelledby^="brand-products"] .ad-card__name a')].map((link) => link.getAttribute("href") ?? "");

describe("the brand pages in the review stage (RD-06, CN-07)", () => {
  it("serves a page for every brand record, and for nothing else", async () => {
    expect(getStage()).toBe("review");
    expect([...(await brandPageSlugs())].sort()).toEqual([...(await listSlugs("brand"))].sort());
  });

  it("draws every brand page from its record: the record's name, summary and enquiry, in both languages", async () => {
    for (const slug of await listSlugs("brand")) {
      for (const locale of LOCALES) {
        const record = await getBrand(locale, slug);
        if (record === null) throw new Error(`the stage serves no record ${slug}`);
        const page = await brandPage(slug, locale);
        expect(page.querySelector("h1"), `${slug} ${locale}`).toHaveTextContent(record.name);
        expect(page, `${slug} ${locale}`).toHaveTextContent(record.summary);
        expect(page.querySelector("#enquiry"), `${slug} ${locale}: the enquiry`).not.toBeNull();
      }
    }
  }, 60_000);

  it("lists on a brand page only products that are records, never a sample of the demo", async () => {
    for (const locale of LOCALES) {
      const records = await recordProductPages(locale);
      for (const slug of await listSlugs("brand")) {
        for (const href of productCardPages(await brandPage(slug, locale))) {
          const page = href.split("#")[0] ?? "";
          const composition = href.includes("#");
          expect(composition || records.has(page), `${slug} ${locale}: ${href}`).toBe(true);
        }
      }
    }
  }, 60_000);

  it("names every brand page after its record and describes it with the record's own text", async () => {
    for (const slug of await listSlugs("brand")) {
      for (const locale of LOCALES) {
        const record = await getBrand(locale, slug);
        if (record === null) throw new Error(`the stage serves no record ${slug}`);
        expect(await generateMetadata(params(slug, locale)), `${slug} ${locale}`).toEqual(pageMeta(record.name, pathFor("brand", slug, "el"), locale, record.seo.description));
      }
    }
  }, 60_000);
});
