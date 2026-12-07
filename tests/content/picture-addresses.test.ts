// Every picture address the site writes comes from one setting, MEDIA_BASE_URL (lib/media-base.ts). Without it, the views
// are exactly what they were: each picture the records' own path, served from public/media. With it, every address under
// /media/ (a picture, a swatch, a close-up, a colour chart, a card's finish, a search thumbnail, a download, a
// configurator's picture) is the store's origin followed by the same path, and no other value of any view changes. Read
// on the real catalogue, through the run's content snapshot (tests/vitest/content-snapshot.ts).
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { itacaData } from "@/components/pages/configurator/itaca-data";
import { octoXData } from "@/components/pages/configurator/octo-x-data";
import { createContentApi } from "@/lib/content/api";
import type { ContentApi } from "@/lib/content/api";
import { LOCALES, PAGE_KEYS } from "@/lib/content/constants";
import type { Locale } from "@/lib/content/constants";
import { createJsonSource } from "@/lib/content/sources/json";
import { mediaAddress } from "@/lib/media-base";

vi.mock("server-only", () => ({}));

const STORE = "https://abc123.public.blob.vercel-storage.com";
const ROOT = join(import.meta.dirname, "..", "..");
const SOURCE = { contentDir: join(ROOT, "content"), manifestFile: join(ROOT, "generated", "media-manifest.json"), stage: "review" } as const;
/** Enough of each kind of page to meet every kind of picture the views carry; every record of them is read elsewhere. */
const SAMPLE = 40;

afterEach(() => {
  vi.unstubAllEnvs();
});

/** Each string of a value with where it is. */
function strings(value: unknown, at = ""): readonly (readonly [string, string])[] {
  if (typeof value === "string") return [[at, value]];
  if (Array.isArray(value)) return value.flatMap((item, index) => strings(item, `${at}[${index}]`));
  if (value !== null && typeof value === "object") return Object.entries(value).flatMap(([key, item]) => strings(item, `${at}.${key}`));
  return [];
}

/** The views of the site in a language: the site, every page, every brand, a sample of collections and products, the search. */
async function views(content: ContentApi, locale: Locale): Promise<Record<string, unknown>> {
  const found: Record<string, unknown> = { site: await content.getSite(locale), search: await content.getSearchIndex(locale) };
  for (const key of PAGE_KEYS) found[`page ${key}`] = await content.getPage(locale, key);
  for (const slug of await content.listSlugs("brand")) found[`brand ${slug}`] = await content.getBrand(locale, slug);
  for (const slug of (await content.listSlugs("collection")).slice(0, SAMPLE)) found[`collection ${slug}`] = await content.getCollection(locale, slug);
  for (const slug of (await content.listSlugs("product")).slice(0, SAMPLE)) found[`product ${slug}`] = await content.getProduct(locale, slug);
  found.collections = await content.listCollections(locale);
  found.products = await content.listProducts(locale, { finishes: true });
  found.tiles = await content.getCategoryPhotograph(locale, "tiles");
  return found;
}

/** The two readings of a value side by side: every string equal, but an address under /media/, which gains the store. */
function expectStoreAddresses(own: unknown, stored: unknown): number {
  const ownStrings = strings(own);
  const storedStrings = strings(stored);
  expect(storedStrings.map(([at]) => at)).toEqual(ownStrings.map(([at]) => at));
  let pictures = 0;
  ownStrings.forEach(([at, value], index) => {
    const [, other] = storedStrings[index] ?? ["", ""];
    if (value.startsWith("/media/")) {
      pictures += 1;
      expect(other, at).toBe(`${STORE}${value}`);
    } else {
      expect(other, at).toBe(value);
    }
  });
  return pictures;
}

describe("the views' picture addresses", () => {
  it("are the records' own paths without MEDIA_BASE_URL, as before, and the store's with it, nothing else changing", { timeout: 120_000 }, async () => {
    const own = createContentApi(createJsonSource(SOURCE), { stage: "review" });
    const unset = createContentApi(createJsonSource(SOURCE), { stage: "review", mediaBase: null });
    const stored = createContentApi(createJsonSource(SOURCE), { stage: "review", mediaBase: STORE });
    let pictures = 0;
    for (const locale of LOCALES as readonly Locale[]) {
      const ownViews = await views(own, locale);
      expect(await views(unset, locale)).toStrictEqual(ownViews);
      expect(strings(ownViews).filter(([, value]) => value.includes(STORE))).toEqual([]);
      pictures += expectStoreAddresses(ownViews, await views(stored, locale));
    }
    expect(pictures).toBeGreaterThan(1000);
  });
});

describe("the configurators' picture addresses", () => {
  it.each(LOCALES as readonly Locale[])("are the data's own paths by default, and the store's through the page's address (%s)", (locale) => {
    const address = (path: string): string => mediaAddress(STORE, path);
    expect(expectStoreAddresses(itacaData(locale), itacaData(locale, address))).toBeGreaterThan(50);
    expect(expectStoreAddresses(octoXData(locale), octoXData(locale, address))).toBeGreaterThan(50);
    expect(itacaData(locale, (path) => path)).toStrictEqual(itacaData(locale));
  });
});

describe("pictureAddresses, the content layer's way in for the pictures outside the records", () => {
  it("writes the store's address with MEDIA_BASE_URL set, and the path itself without", async () => {
    vi.resetModules();
    const { pictureAddresses } = await import("@/lib/content");
    expect(pictureAddresses()("/media/a/b.webp")).toBe("/media/a/b.webp");
    vi.stubEnv("MEDIA_BASE_URL", STORE);
    const address = pictureAddresses();
    expect(address("/media/a/b.webp")).toBe(`${STORE}/media/a/b.webp`);
    expect(address("/brands/kronos.svg")).toBe("/brands/kronos.svg");
  });
});
