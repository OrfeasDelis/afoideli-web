// RD-02 and the stage guard (wave 8): the search document is an address any browser may keep, so at the production stage it
// must hold the published records and nothing else: no record in review, no demo page. Run over a copy of content/ in which
// a handful of records are published (tests/fixtures/production-content.ts); what the document should hold is read from that
// copy's own files, so no record is named here.
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { GET } from "@/app/[locale]/(site)/search/index/[version]/route";
import { siteSearchDocument } from "@/components/prototype/site-search";
import { publishedCopy } from "../fixtures/production-content";

const ROOT = join(import.meta.dirname, "..", "..");
let site: string;

beforeAll(() => {
  site = mkdtempSync(join(tmpdir(), "production-search-"));
  publishedCopy(join(ROOT, "content"), join(ROOT, "public"), site);
  vi.spyOn(process, "cwd").mockReturnValue(site);
  vi.stubEnv("SITE_STAGE", "production");
  vi.stubEnv("SITE_URL", "https://www.example.test");
});
afterAll(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  rmSync(site, { recursive: true, force: true });
});

const FOLDERS = { brands: "brands", collections: "collections", products: "products" } as const;

/** The Greek addresses of the copy's records of a folder, those published and those not. */
function addresses(folder: keyof typeof FOLDERS): { readonly published: readonly string[]; readonly held: readonly string[] } {
  const records = readdirSync(join(site, "content", folder))
    .filter((name) => name.endsWith(".json"))
    .map((name) => JSON.parse(readFileSync(join(site, "content", folder, name), "utf8")) as { slug: string; status: string });
  const href = (record: { slug: string }): string => `/${FOLDERS[folder]}/${record.slug}`;
  return { published: records.filter((record) => record.status === "published").map(href), held: records.filter((record) => record.status !== "published").map(href) };
}

describe("the search document at the production stage", () => {
  it("holds exactly the published brands, collections and products, in both languages", async () => {
    const folders = Object.keys(FOLDERS) as (keyof typeof FOLDERS)[];
    const published = folders.flatMap((folder) => addresses(folder).published);
    const held = folders.flatMap((folder) => addresses(folder).held);
    expect(published.length).toBeGreaterThan(0);
    expect(held.length).toBeGreaterThan(0);
    const greek = await siteSearchDocument("el");
    expect(new Set(greek.entries.map((entry) => entry.href))).toEqual(new Set(published));
    const english = await siteSearchDocument("en");
    expect(new Set(english.entries.map((entry) => entry.href))).toEqual(new Set(published.map((href) => `/en${href}`)));
  });

  it("is what the route serves to any browser", async () => {
    const document = await siteSearchDocument("el");
    const response = await GET(new Request(`http://localhost:3000/search/index/${document.version}`), { params: Promise.resolve({ locale: "el", version: document.version }) });
    expect(response.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
    expect(JSON.parse(await response.text())).toEqual(document);
  });
});
