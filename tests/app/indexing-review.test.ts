// The review stage keeps the site out of search engines: robots.txt disallows everything and names no sitemap, the
// sitemap lists nothing, and every page says noindex, nofollow, over the real content/ as it stands. A page with no text
// of its own takes no description while the site record's is placeholder copy, which no page's metadata ever carries
// (components/pages/page-titles.ts).
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import * as siteLayout from "@/app/[locale]/(site)/layout";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { servedPagePaths } from "@/components/pages/site-pages";
import { listProducts } from "@/lib/content";

afterEach(() => {
  vi.unstubAllEnvs();
});

const params = (locale: string) => ({ params: Promise.resolve({ locale }) });

describe("the review stage", () => {
  it("disallows everything in robots.txt and names no sitemap", () => {
    expect(robots()).toEqual({ rules: { userAgent: "*", disallow: "/" } });
  });

  it("disallows everything even with an origin set", () => {
    vi.stubEnv("SITE_URL", "https://www.example.test");
    expect(robots()).toEqual({ rules: { userAgent: "*", disallow: "/" } });
  });

  it("lists nothing in the sitemap", async () => {
    vi.stubEnv("SITE_URL", "https://www.example.test");
    expect(await sitemap()).toEqual([]);
  });

  it("says noindex, nofollow on every page, in both languages", async () => {
    for (const locale of ["el", "en"]) {
      const metadata = await siteLayout.generateMetadata(params(locale));
      expect(metadata.robots).toEqual({ index: false, follow: false });
    }
  });

  it("gives a page no description while the site record's is placeholder copy, and no absolute base without an origin", async () => {
    const metadata = await siteLayout.generateMetadata(params("el"));
    expect(metadata).not.toHaveProperty("description");
    expect(metadata).not.toHaveProperty("metadataBase");
    expect(metadata.title).toEqual({ default: "Αφοί Δελή Ε.Ε.", template: "%s · Αφοί Δελή Ε.Ε." });
  });

  it("makes the addresses absolute against SITE_URL once it is set", async () => {
    vi.stubEnv("SITE_URL", "https://www.example.test");
    expect((await siteLayout.generateMetadata(params("en"))).metadataBase).toEqual(new URL("https://www.example.test"));
  });
});

describe("the pages the site serves (the sitemap's list, empty in this stage)", () => {
  it("lists every page by its Greek path once, the demo products' pages among them at the review stage", async () => {
    const paths = await servedPagePaths();
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths).toEqual(expect.arrayContaining(["/", "/brands", "/collections", "/showrooms", "/contact", "/credits", "/collections/kronos-pierre-vive", "/products/flow"]));
    for (const path of paths) expect(path.startsWith("/en")).toBe(false);
  });

  it("leaves out every address that only redirects or lists nothing", async () => {
    const paths = await servedPagePaths();
    for (const redirect of ["/collections/kore", "/collections/giant", "/collections/crush", "/kitchens/kover-kitchen-outdoor"]) expect(paths).not.toContain(redirect);
    for (const path of paths) expect(path.startsWith("/kitchens/")).toBe(false);
    const compositions = (await listProducts("el", { category: "kitchens" })).items.map((card) => `/products/${card.slug}`);
    expect(compositions.length).toBeGreaterThan(0);
    for (const composition of compositions) expect(paths).not.toContain(composition);
  });
});
