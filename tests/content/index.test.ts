// lib/content/index.ts: what templates import, the one way in to the content. It exports exactly the functions below:
// the reads and lists of the records, getStage (the stage the site serves) and getErrorContact (the showrooms' phones
// and the email for the error page shown when the site's layout fails; tests/content/error-contact.test.ts). It binds
// them to the adapter CONTENT_SOURCE names (json: content/ and public/ under the working folder) at the stage
// SITE_STAGE names, creates that adapter once, and answers null for a record that does not exist.
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { JsonSourceOptions } from "@/lib/content/sources/json";

const created: JsonSourceOptions[] = [];

vi.mock("server-only", () => ({}));
vi.mock("@/lib/content/sources/json", async () => {
  const { createMemorySource } = await import("@/lib/content/sources/memory");
  const { contentFiles } = await import("./fixtures");
  return {
    createJsonSource: (options: JsonSourceOptions) => {
      created.push(options);
      return createMemorySource(contentFiles());
    },
  };
});

const FUNCTIONS = [
  "getSite",
  "getPage",
  "listBrands",
  "getBrand",
  "listCollections",
  "getCollection",
  "listProducts",
  "getProduct",
  // The photograph a category stands for, which reads the records' rights.
  "getCategoryPhotograph",
  "listShowrooms",
  "getShowroom",
  "listStories",
  "getSearchIndex",
  "listSlugs",
  "listRoutes",
  // What each brand record says of its maker's mark.
  "listBrandMarks",
  "getStage",
  "getErrorContact",
  // The address of a picture named outside the records (the configurators' data), as the views write theirs.
  "pictureAddresses",
];

beforeEach(() => {
  created.length = 0;
  vi.resetModules();
});
afterEach(() => {
  vi.unstubAllEnvs();
});

describe("@/lib/content", () => {
  it("exports exactly the data layer's functions, and the stage", async () => {
    const content = await import("@/lib/content");
    expect(Object.keys(content).sort()).toEqual([...FUNCTIONS].sort());
    for (const name of FUNCTIONS) expect(typeof content[name as keyof typeof content], name).toBe("function");
  });

  it("reads content/ and the picture list of the working folder through one JSON adapter, in the review stage by default", async () => {
    const content = await import("@/lib/content");
    expect((await content.getSite("el")).company.email).toBe("info@example.test");
    expect((await content.listBrands("en")).total).toBe(2);
    expect(await content.listSlugs("collection")).toEqual(["brand-a-collection-1", "brand-b-collection-1"]);
    expect(created).toEqual([{ contentDir: join(process.cwd(), "content"), manifestFile: join(process.cwd(), "generated", "media-manifest.json"), stage: "review" }]);
  });

  it("answers null for a slug that names no record, in every getter", async () => {
    const content = await import("@/lib/content");
    expect(await content.getBrand("el", "no-such-brand")).toBeNull();
    expect(await content.getCollection("en", "no-such-collection")).toBeNull();
    expect(await content.getProduct("el", "no-such-product")).toBeNull();
    expect(await content.getShowroom("en", "no-such-showroom")).toBeNull();
    expect(await content.getProduct("el", "brand-a-product-1")).toMatchObject({ href: "/products/brand-a-product-1" });
    expect((await content.getPage("en", "home"))?.href).toBe("/en");
  });

  it("serves every function from the same adapter", async () => {
    const content = await import("@/lib/content");
    await Promise.all([
      content.getCollection("el", "brand-a-collection-1"),
      content.listCollections("el"),
      content.listProducts("en"),
      content.listShowrooms("el"),
      content.listStories("en"),
      content.getSearchIndex("el"),
      content.listRoutes(),
    ]);
    expect(created).toHaveLength(1);
  });

  it("passes the stage SITE_STAGE names to the adapter, and names it", async () => {
    vi.stubEnv("SITE_STAGE", "production");
    vi.stubEnv("SITE_URL", "https://www.example.test");
    const content = await import("@/lib/content");
    await content.listBrands("el");
    expect(created[0]?.stage).toBe("production");
    expect(content.getStage()).toBe("production");
    vi.stubEnv("SITE_STAGE", "");
    expect(content.getStage()).toBe("review");
  });

  it("rejects with the environment's error when it is invalid", async () => {
    vi.stubEnv("SITE_STAGE", "staging");
    const content = await import("@/lib/content");
    await expect(content.getSite("el")).rejects.toThrow(/SITE_STAGE: must be one of review, production/);
  });
});
