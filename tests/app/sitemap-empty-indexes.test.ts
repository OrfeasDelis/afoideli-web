// BR-15's second half (round 17, wave 8; the owner's «Fix all three»): the Collections and Showrooms pages say so when the
// stage lists nothing on them (BR-15's first half), and the sitemap leaves each out, in Greek and in English, for as long as
// it lists nothing, from what the stage serves. Here nothing is published but the site record (a copy of content/,
// tests/fixtures/production-content.ts): both indexes are left out, and every page that still stands is listed. The
// companion file, sitemap-showrooms-empty.test.ts, publishes collections and no showroom.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import sitemap from "@/app/sitemap";
import { loadCollectionEntries } from "@/components/prototype/CollectionsView";
import { listShowrooms } from "@/lib/content";
import { publishedCopy } from "../fixtures/production-content";

const ROOT = join(import.meta.dirname, "..", "..");
const ORIGIN = "https://www.example.test";
let site: string;

beforeAll(() => {
  site = mkdtempSync(join(tmpdir(), "sitemap-empty-indexes-"));
  publishedCopy(join(ROOT, "content"), join(ROOT, "public"), site, { records: [], holdBack: [] });
  vi.spyOn(process, "cwd").mockReturnValue(site);
  vi.stubEnv("SITE_STAGE", "production");
  vi.stubEnv("SITE_URL", ORIGIN);
});
afterAll(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  rmSync(site, { recursive: true, force: true });
});

const both = (path: string): readonly string[] => [new URL(path, ORIGIN).href, new URL(path === "/" ? "/en" : `/en${path}`, ORIGIN).href];

describe("the sitemap while the stage serves no collection and no showroom", () => {
  it("serves none: the two indexes list nothing", async () => {
    for (const locale of ["el", "en"] as const) {
      expect(await loadCollectionEntries(locale)).toEqual([]);
      expect((await listShowrooms(locale)).items).toEqual([]);
    }
  });

  it("leaves out the Collections and Showrooms pages in both languages", async () => {
    const listed = (await sitemap()).map((entry) => entry.url);
    for (const path of ["/collections", "/showrooms"]) for (const url of both(path)) expect(listed, url).not.toContain(url);
  });

  it("still lists Home, Brands, Contact and the credits in both languages", async () => {
    const listed = (await sitemap()).map((entry) => entry.url);
    for (const path of ["/", "/brands", "/contact", "/credits"]) for (const url of both(path)) expect(listed, url).toContain(url);
  });
});
