// @vitest-environment jsdom
// Every reader of a product's finishes, through the site's own page wiring, for a product that takes articles sold
// separately (ProductOption.separate: a handle or a rosette its maker sells as an article of its own). Run over a copy of
// content/ to which one product is added, in the first tap collection whose card has a photograph, which it takes for its
// own card: two finishes of its own without a material image, and three handles, each with one. Its collection page's cell names its own two
// finishes, as a cell whose finishes have no image does; the tap listing's card counts two, and the listing's finish
// filter offers its own finishes and no handle; the search finds it by its own finishes and never by a handle, and
// the results page counts two; its own page draws the handles as a list of their own. Before the articles were told
// apart, the cell showed four dots and «+1», the card «5 φινιρίσματα», and a handle's name was a finish in the filter
// and the search. The added record is a test record in a temporary folder; nothing in content/ changes.
import "@testing-library/jest-dom/vitest";
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { cleanup, within } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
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
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn(), getTranslations: vi.fn() }));

import CollectionRoute from "@/app/[locale]/(site)/collections/[collection]/page";
import ProductRoute from "@/app/[locale]/(site)/products/[product]/page";
import { CategoryView } from "@/components/pages/CategoryViews";
import { siteTranslator } from "@/components/pages/messages";
import { searchResults } from "@/components/pages/search-results";
import { countLabel } from "@/components/site/count-label";
import { unitOf } from "@/components/site/i18n";
import { renderClient } from "../behaviour/render-client.tsx";

const ROOT = join(import.meta.dirname, "..", "..");
const LOCALES = ["el", "en"] as const;
type Locale = (typeof LOCALES)[number];

/** Words no record holds: the product's own finishes, then its handles. */
const OWN = { el: ["Δοκιμοχρώμιο", "Δοκιμομπρούντζος"], en: ["Testchromium", "Testbronzium"] } as const;
const HANDLES = { el: ["Δοκιμοξύλο", "Δοκιμομάρμαρο", "Δοκιμορητίνη"], en: ["Testwoodium", "Testmarblium", "Testresinium"] } as const;

interface Collection {
  readonly id: string;
  readonly brand: string;
  readonly category?: string | null;
  readonly media: { readonly card: { readonly src: string | null } & Readonly<Record<string, unknown>> };
}

let site: string;
let collection: Collection;
let slug: string;

/** The first tap collection, by file name, whose card has a photograph: its picture stands for the handles' material. */
function tapCollection(content: string): Collection {
  const found = readdirSync(join(content, "collections"))
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => JSON.parse(readFileSync(join(content, "collections", name), "utf8")) as Collection)
    .find((record) => record.category === "taps" && record.media.card.src !== null);
  if (found === undefined) throw new Error("content/ holds no tap collection with a card photograph");
  return found;
}

function testProduct(id: string, of: Collection): object {
  const words = (list: { readonly el: readonly string[]; readonly en: readonly string[] }, position: number) => ({ el: list.el[position], en: list.en[position] });
  return {
    id,
    slug: id,
    status: "review",
    sources: [{ label: "Test record of tests/pages/separate-options-readers.test.tsx", file: null }],
    name: "ZZ-SEPARATE",
    brand: of.brand,
    collection: of.id,
    category: "taps",
    type: { el: "Μπαταρία δοκιμής", en: "Test mixer" },
    summary: null,
    use: ["basin"],
    formats: [],
    formatLegend: [],
    finishes: [
      ...OWN.el.map((_, position) => ({ id: `own-${position + 1}`, name: words(OWN, position), swatch: null, status: "documented" })),
      ...HANDLES.el.map((_, position) => ({
        id: `handle-${position + 1}`,
        name: words(HANDLES, position),
        swatch: of.media.card.src,
        status: "documented",
        note: { el: `ZZH${position + 1}`, en: `ZZH${position + 1}` },
        group: { el: "Λαβή δοκιμής, παραγγέλνεται χωριστά", en: "Test handle, ordered separately" },
        separate: true,
      })),
    ],
    keyFacts: [],
    downloads: [],
    enquiry: { types: ["info"] },
    gallery: [],
    // The collection's card photograph, as recorded: a cell draws a product with a photograph, and its finishes under it.
    media: { card: of.media.card },
    imageMode: "isolated",
  };
}

beforeAll(() => {
  site = mkdtempSync(join(tmpdir(), "separate-options-"));
  cpSync(join(ROOT, "content"), join(site, "content"), { recursive: true });
  symlinkSync(join(ROOT, "public"), join(site, "public"));
  symlinkSync(join(ROOT, "generated"), join(site, "generated"));
  collection = tapCollection(join(site, "content"));
  slug = `${collection.brand}-zz-separate-test`;
  writeFileSync(join(site, "content", "products", `${slug}.json`), `${JSON.stringify(testProduct(slug, collection), null, 2)}\n`);
  vi.spyOn(process, "cwd").mockReturnValue(site);
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    },
  );
});
afterEach(cleanup);
afterAll(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  rmSync(site, { recursive: true, force: true });
});

const href = (locale: Locale): string => `${locale === "el" ? "" : "/en"}/products/${slug}`;
const twoFinishes = (locale: Locale): string => countLabel(2, unitOf(siteTranslator(locale, "site.units"), "finishes"));

/** A route's page, rendered (an async view called first). */
async function route(page: Promise<unknown>, locale: Locale): Promise<HTMLElement> {
  const element = (await page) as ReactElement<Record<string, unknown>>;
  const type = element.type as unknown;
  const resolved = typeof type === "function" && type.constructor.name === "AsyncFunction" ? ((await (type as (props: unknown) => Promise<ReactElement>)(element.props)) as ReactElement) : element;
  return renderClient(resolved, { locale }).container;
}

/** A category's page, its frame an async server component rendered by calling it. */
async function category(id: string, locale: Locale): Promise<HTMLElement> {
  const element = (await CategoryView({ id, locale })) as ReactElement<Record<string, unknown>>;
  const frame = element.type as (props: Record<string, unknown>) => Promise<ReactElement>;
  return renderClient(await frame(element.props), { locale }).container;
}

describe.each(LOCALES)("a product that takes articles sold separately (%s)", (locale) => {
  it("is named by its own finishes on its collection page's cell, as a cell whose finishes have no image is", async () => {
    const page = await route(CollectionRoute({ params: Promise.resolve({ locale, collection: collection.id }) }), locale);
    const cell = page.querySelector(`li.fb-fit-cell[id="${slug}"]`) as HTMLElement;
    expect(cell).not.toBeNull();
    expect(cell.querySelector(".fb-fit-dots")).toHaveClass("fb-fit-dots--count");
    expect(cell.querySelector(".fb-fit-dots")).toHaveTextContent(twoFinishes(locale));
    expect(cell.querySelectorAll(".fb-fit-dot")).toHaveLength(0);
  });

  it("is counted by its own finishes on the tap listing, whose finish filter offers them and no article", async () => {
    const page = await category("taps", locale);
    const card = page.querySelector(`a[href="${href(locale)}"]`)?.closest("article") as HTMLElement;
    expect(card).toHaveTextContent(twoFinishes(locale));
    const filters = [...page.querySelectorAll('.ad-popover[role="group"]')].flatMap((popover) => [...popover.querySelectorAll(".ad-check__text")].map((label) => label.textContent ?? ""));
    for (const word of OWN[locale]) expect(filters).toContain(word);
    for (const word of HANDLES[locale]) expect(filters).not.toContain(word);
  });

  it("is found by its own finishes in the search, and its results card counts them, but never by an article", async () => {
    const own = await searchResults(locale, OWN[locale][0]);
    const card = own.products.find((element) => (element.props as { href?: string }).href === href(locale)) as ReactElement<{ facts?: readonly string[] }>;
    expect(card.props.facts).toEqual([twoFinishes(locale)]);
    for (const word of HANDLES[locale]) {
      const found = await searchResults(locale, word);
      expect(found.products.map((element) => (element.props as { href?: string }).href), word).not.toContain(href(locale));
    }
  });

  it("shows its articles on its own page alone, as a list of their own after its finishes", async () => {
    const page = await route(ProductRoute({ params: Promise.resolve({ locale, product: slug }) }), locale);
    const options = page.querySelector("[data-block=options] .fb-product-options") as HTMLElement;
    // The finishes, their status line, then the articles: a list of their own, not a second group of finishes.
    expect([...options.children].map((child) => child.tagName.toLowerCase())).toEqual(["fieldset", "p", "fieldset"]);
    const [finishes, articles] = [...options.querySelectorAll("fieldset")];
    expect(within(finishes as HTMLElement).getAllByRole("radio").map((radio) => radio.textContent)).toEqual([...OWN[locale]]);
    expect(within(articles as HTMLElement).getAllByRole("radio").map((radio) => radio.textContent)).toEqual(HANDLES[locale].map((word, position) => `${word}ZZH${position + 1}`));
  });
});
