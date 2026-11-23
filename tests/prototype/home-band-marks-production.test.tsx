// @vitest-environment jsdom
// Home's ink band follows what the brand records say of their marks, at the production stage too (round 17, wave 9; the
// owner's «Move it into the brand's record»). Over a copy of content/ with the test publication (tests/fixtures/
// production-content.ts), the property `logo.onInk: false` is taken off every record that has it and given to two other
// brands of the owner's list with a logo file, one record published and one the publish gate holds back: the band then
// writes those two by name and draws the logos of the brands it no longer marks. A held-back record still decides, since
// the owner's brands stand in the band and their logo files are drawn at every stage. Every brand is chosen from the
// records, the owner's list and public/brands/, never by name; no record of the real content/ changes.
import "@testing-library/jest-dom/vitest";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { cleanup } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ notFound: vi.fn(), permanentRedirect: vi.fn(), redirect: vi.fn(), usePathname: (): string | null => null }));
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn(), getTranslations: vi.fn() }));

import { HomePage } from "@/components/floor-bath/home/HomePage";
import { BRANDS, linkedBrands } from "@/components/prototype/brands";
import { brandLogos } from "@/lib/brand-logos";
import { getStage } from "@/lib/content";
import { publishedCopy } from "../fixtures/production-content";
import { renderClient } from "../behaviour/render-client.tsx";

const ROOT = join(import.meta.dirname, "..", "..");

type Stored = Record<string, unknown> & { readonly slug: string; readonly status: string; readonly logo?: { readonly onInk: boolean } };

let site: string;
/** The brands the copy's records mark as off ink, and those whose mark the copy took off. */
let marked: readonly string[];
let unmarked: readonly string[];

beforeAll(() => {
  site = mkdtempSync(join(tmpdir(), "home-band-marks-production-"));
  publishedCopy(join(ROOT, "content"), join(ROOT, "public"), site);
  const dir = join(site, "content", "brands");
  const records = readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .map((name) => ({ file: join(dir, name), record: JSON.parse(readFileSync(join(dir, name), "utf8")) as Stored }));
  const logos = brandLogos();
  const write = (file: string, record: Stored): void => writeFileSync(file, `${JSON.stringify(record, null, 2)}\n`);
  const had = records.filter(({ record }) => record.logo !== undefined);
  for (const { file, record } of had) write(file, Object.fromEntries(Object.entries(record).filter(([key]) => key !== "logo")) as Stored);
  unmarked = had.filter(({ record }) => record.logo?.onInk === false).map(({ record }) => record.slug);
  // Brands the band holds at every stage, whatever their record's status: the owner's list (brands.ts, BRANDS).
  const owners = new Set(BRANDS.map((brand) => brand.id));
  const candidates = records.filter(({ record }) => record.logo === undefined && logos[record.slug] !== undefined && owners.has(record.slug));
  const published = candidates.find(({ record }) => record.status === "published");
  const held = candidates.find(({ record }) => record.status !== "published");
  if (published === undefined || held === undefined) throw new Error("the copy holds no published and no held-back brand with a logo file");
  for (const { file, record } of [published, held]) write(file, { ...record, logo: { onInk: false } });
  marked = [published.record.slug, held.record.slug];
  vi.spyOn(process, "cwd").mockReturnValue(site);
  vi.stubEnv("SITE_STAGE", "production");
  vi.stubEnv("SITE_URL", "https://www.example.test");
  vi.stubGlobal("IntersectionObserver", class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  });
});
afterEach(cleanup);
afterAll(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  rmSync(site, { recursive: true, force: true });
});

describe("Home's ink band at the production stage", () => {
  it("writes by name the brands the records mark, a held-back record's included, and draws the logos of the others", async () => {
    expect(getStage()).toBe("production");
    expect(unmarked.length, "a record of content/ marks a brand").toBeGreaterThan(0);
    const logos = brandLogos();
    const brands = await linkedBrands();
    for (const slug of [...marked, ...unmarked]) expect(brands.some((brand) => brand.id === slug), slug).toBe(true);
    const element = (await HomePage({ locale: "el" })) as ReactElement;
    const { container } = renderClient(element, { locale: "el" });
    const items = [...container.querySelectorAll("#home-brands-line > li")];
    expect(items).toHaveLength(brands.length);
    brands.forEach((brand, index) => {
      const drawn = logos[brand.id] !== undefined && !marked.includes(brand.id);
      expect(items[index]?.querySelector("img.fb-home-brand__logo") !== null, brand.id).toBe(drawn);
      if (!drawn) expect(items[index], brand.id).toHaveTextContent(brand.name);
    });
    for (const slug of unmarked) expect(logos[slug], `${slug} has a logo file to draw once unmarked`).toBeDefined();
  }, 30_000);
});
