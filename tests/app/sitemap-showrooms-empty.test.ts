// BR-15's second half (round 17, wave 8), the companion of sitemap-empty-indexes.test.ts: each index is judged on its own.
// Here the shared production fixture's collections are published (tests/fixtures/production-content.ts, TEST_PUBLICATION)
// and its showroom is not: the Collections page lists them and stands in the sitemap in both languages; the Showrooms page
// lists nothing and is left out in both.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import sitemap from "@/app/sitemap";
import { loadCollectionEntries } from "@/components/prototype/CollectionsView";
import { listShowrooms } from "@/lib/content";
import { publishedCopy, TEST_PUBLICATION } from "../fixtures/production-content";

const ROOT = join(import.meta.dirname, "..", "..");
const ORIGIN = "https://www.example.test";
let site: string;

beforeAll(() => {
  site = mkdtempSync(join(tmpdir(), "sitemap-showrooms-empty-"));
  publishedCopy(join(ROOT, "content"), join(ROOT, "public"), site, { ...TEST_PUBLICATION, records: TEST_PUBLICATION.records.filter((path) => !path.startsWith("showrooms/")) });
  vi.spyOn(process, "cwd").mockReturnValue(site);
  vi.stubEnv("SITE_STAGE", "production");
  vi.stubEnv("SITE_URL", ORIGIN);
});
afterAll(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  rmSync(site, { recursive: true, force: true });
});

const both = (path: string): readonly string[] => [new URL(path, ORIGIN).href, new URL(`/en${path}`, ORIGIN).href];

describe("the sitemap while the stage serves collections and no showroom", () => {
  it("lists the Collections page in both languages, since it lists the collections the stage serves", async () => {
    expect((await loadCollectionEntries("el")).length).toBeGreaterThan(0);
    const listed = (await sitemap()).map((entry) => entry.url);
    for (const url of both("/collections")) expect(listed, url).toContain(url);
  });

  it("leaves out the Showrooms page in both languages, since it lists none", async () => {
    expect((await listShowrooms("el")).items).toEqual([]);
    const listed = (await sitemap()).map((entry) => entry.url);
    for (const url of both("/showrooms")) expect(listed, url).not.toContain(url);
  });
});
