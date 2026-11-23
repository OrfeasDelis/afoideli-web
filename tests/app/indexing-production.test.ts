// The production stage opens the site to search engines while the password is off (round 17, R-29, R-30), over a copy of
// content/ in which a handful of records are published (tests/fixtures/production-content.ts): robots.txt allows the
// pages, keeps crawlers off the agent API and names the sitemap; the sitemap lists every page the site serves, in Greek
// and in English, each with both versions and x-default at absolute addresses, and nothing it does not serve; every page
// says index, follow and is described by the site record's description unless it has its own. With the password on,
// all of it closes again. No record of the real content/ is published by this test.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import * as brandRoute from "@/app/[locale]/(site)/brands/[brand]/page";
import * as collectionRoute from "@/app/[locale]/(site)/collections/[collection]/page";
import * as siteLayout from "@/app/[locale]/(site)/layout";
import * as productRoute from "@/app/[locale]/(site)/products/[product]/page";
import * as showroomRoute from "@/app/[locale]/(site)/showrooms/[showroom]/page";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { renderToStaticMarkup } from "react-dom/server";
import { OCTO_PATH } from "@/components/prototype/configurator/octo-x-data";
import { ShowroomStructuredData } from "@/components/prototype/ShowroomStructuredData";
import { getCollection, getShowroom, getSite } from "@/lib/content";
import { publishedCopy } from "../fixtures/production-content";

const ROOT = join(import.meta.dirname, "..", "..");
const ORIGIN = "https://www.example.test";
const DIGEST = "b".repeat(64);
let site: string;

beforeAll(() => {
  site = mkdtempSync(join(tmpdir(), "indexing-production-"));
  publishedCopy(join(ROOT, "content"), join(ROOT, "public"), site);
  vi.spyOn(process, "cwd").mockReturnValue(site);
  vi.stubEnv("SITE_STAGE", "production");
  vi.stubEnv("SITE_URL", ORIGIN);
});
afterEach(() => {
  vi.stubEnv("SITE_ACCESS_PASSWORD_SHA256", "");
});
afterAll(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  rmSync(site, { recursive: true, force: true });
});

const params = <T extends Record<string, string>>(values: T) => ({ params: Promise.resolve(values) });

describe("robots.txt at the production stage", () => {
  it("allows the pages, keeps crawlers off the agent API and names the sitemap", () => {
    expect(robots()).toEqual({ rules: { userAgent: "*", allow: "/", disallow: "/api" }, sitemap: `${ORIGIN}/sitemap.xml` });
  });

  it("disallows everything while the site password is on", () => {
    vi.stubEnv("SITE_ACCESS_PASSWORD_SHA256", DIGEST);
    expect(robots()).toEqual({ rules: { userAgent: "*", disallow: "/" } });
  });
});

describe("the sitemap at the production stage", () => {
  const urls = async (): Promise<readonly string[]> => (await sitemap()).map((entry) => entry.url);

  it("lists Home, the indexes, Contact and the credits in both languages", async () => {
    const listed = await urls();
    for (const path of ["/", "/brands", "/collections", "/showrooms", "/contact", "/credits"]) {
      expect(listed).toContain(new URL(path, ORIGIN).href);
      expect(listed).toContain(new URL(path === "/" ? "/en" : `/en${path}`, ORIGIN).href);
    }
  });

  it("lists every published record's page and the categories and spaces that hold them", async () => {
    const listed = await urls();
    const expected = [
      "/brands/tubes", "/brands/kronos", "/brands/zucchetti",
      "/collections/tubes-terre", "/collections/kronos-kore", "/collections/zucchetti-octo-x",
      "/products/zucchetti-z94005", "/products/zucchetti-z94251",
      "/showrooms/peristeri",
      "/categories/tiles", "/categories/taps", "/categories/radiators",
      "/spaces/bathroom", "/spaces/floors-walls",
    ];
    for (const path of expected) {
      expect(listed, path).toContain(`${ORIGIN}${path}`);
      expect(listed, path).toContain(`${ORIGIN}/en${path}`);
    }
  });

  it("lists nothing the stage does not serve: held-back records, the demo's pages, redirects and empty categories", async () => {
    const listed = await urls();
    const absent = [
      "/products/zucchetti-zox379", "/products/zucchetti-zox417", "/products/zucchetti-zox5737",
      "/collections/pierre-vive", "/collections/sensiterre", "/brands/florim", "/brands/mutina", "/showrooms/kolonaki",
      "/collections/kore", "/kitchens/kover-kitchen-outdoor",
      "/categories/sanitary", "/categories/kitchens", "/spaces/kitchen",
      // Wave 8b (RD-07): Octo X's old product address leads to its configurator on its collection page (D-09): a redirect.
      OCTO_PATH,
    ];
    for (const path of absent) {
      expect(listed, path).not.toContain(`${ORIGIN}${path}`);
      expect(listed, path).not.toContain(`${ORIGIN}/en${path}`);
    }
  });

  it("names, for every entry, its Greek and English versions and the Greek page as x-default, absolute, each page once per language", async () => {
    const entries = await sitemap();
    expect(new Set(entries.map((entry) => entry.url)).size).toBe(entries.length);
    for (const entry of entries) {
      const languages = entry.alternates?.languages as Record<string, string>;
      expect(Object.keys(languages)).toEqual(["el", "en", "x-default"]);
      expect(languages["x-default"]).toBe(languages.el);
      expect([languages.el, languages.en]).toContain(entry.url);
      for (const address of Object.values(languages)) expect(address.startsWith(`${ORIGIN}/`)).toBe(true);
      expect(entries.some((other) => other.url === languages.el)).toBe(true);
      expect(entries.some((other) => other.url === languages.en)).toBe(true);
    }
  });

  it("lists nothing while the site password is on", async () => {
    vi.stubEnv("SITE_ACCESS_PASSWORD_SHA256", DIGEST);
    expect(await sitemap()).toEqual([]);
  });
});

describe("the pages' metadata at the production stage", () => {
  it("says index, follow, with absolute addresses on SITE_URL and the site record's description", async () => {
    for (const locale of ["el", "en"] as const) {
      const metadata = await siteLayout.generateMetadata(params({ locale }));
      expect(metadata.robots).toEqual({ index: true, follow: true });
      expect(metadata.metadataBase).toEqual(new URL(ORIGIN));
      expect(metadata.description).toBe((await getSite(locale)).seo.description);
      expect(metadata.description).not.toBe("");
    }
  });

  it("says noindex, nofollow while the site password is on", async () => {
    vi.stubEnv("SITE_ACCESS_PASSWORD_SHA256", DIGEST);
    expect((await siteLayout.generateMetadata(params({ locale: "el" }))).robots).toEqual({ index: false, follow: false });
  });

  it("describes a record's page by the record's own text, in its language", async () => {
    for (const locale of ["el", "en"] as const) {
      const kore = await getCollection(locale, "kronos-kore");
      const metadata = await collectionRoute.generateMetadata(params({ locale, collection: "kronos-kore" }));
      expect(metadata.description).toBe(kore?.seo.description);
      expect(metadata.description).toBeTruthy();
    }
    for (const [route, values] of [
      [brandRoute, { locale: "en", brand: "kronos" }],
      [productRoute, { locale: "el", product: "zucchetti-z94005" }],
      [showroomRoute, { locale: "en", showroom: "peristeri" }],
    ] as const) {
      const metadata = await (route.generateMetadata as (props: unknown) => Promise<{ description?: string }>)(params(values));
      expect(metadata.description, JSON.stringify(values)).toBeTruthy();
      expect(metadata.description).not.toContain("[PLACEHOLDER]");
    }
  });
});

describe("a published showroom's structured data (D-11)", () => {
  it("is written on its page at the production stage, from the record's facts, in the page's language", async () => {
    for (const locale of ["el", "en"] as const) {
      const room = await getShowroom(locale, "peristeri");
      expect(room).not.toBeNull();
      const element = await ShowroomStructuredData({ room: room as NonNullable<typeof room>, locale });
      expect(element).not.toBeNull();
      const markup = renderToStaticMarkup(element as NonNullable<typeof element>);
      const data = JSON.parse(markup.replace(/^<script type="application\/ld\+json">/u, "").replace(/<\/script>$/u, "")) as Record<string, unknown>;
      expect(data["@type"]).toBe("Store");
      expect(data.address).toBe(room?.address.join(", "));
      expect(data.url).toBe(`${ORIGIN}${room?.href}`);
      expect(data.name).toBe(`${(await getSite(locale)).company.name} · ${room?.name}`);
    }
  });
});
