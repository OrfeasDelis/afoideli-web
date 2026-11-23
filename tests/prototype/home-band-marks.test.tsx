// @vitest-environment jsdom
// Home's ink band and the makers' marks (round 17, wave 9; the owner's «Move it into the brand's record»): the band draws a
// brand's logo file in paper unless the brand's record says that the mark cannot stand on an ink ground (`logo.onInk`
// false), and then writes the brand's name, as it writes the name of a brand with no logo file. What the records say
// decides, never a list in Home's code: Home's code names no brand. Read here over content/ as it is, in the review stage;
// tests/prototype/home-band-marks-production.test.tsx moves the property between records at the production stage.
import "@testing-library/jest-dom/vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ notFound: vi.fn(), permanentRedirect: vi.fn(), redirect: vi.fn(), usePathname: (): string | null => null }));
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn(), getTranslations: vi.fn() }));

import { HomePage } from "@/components/floor-bath/home/HomePage";
import { linkedBrands } from "@/components/prototype/brands";
import { brandLogos, inkLogos } from "@/lib/brand-logos";
import { renderClient } from "../behaviour/render-client.tsx";

const ROOT = join(import.meta.dirname, "..", "..");

beforeAll(() => {
  vi.stubGlobal("IntersectionObserver", class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  });
});
afterEach(cleanup);
afterAll(() => vi.unstubAllGlobals());

interface StoredBrand {
  readonly slug: string;
  readonly logo?: { readonly onInk: boolean };
}

/** Every brand record of content/, read as stored. */
function brandRecords(): readonly StoredBrand[] {
  const dir = join(ROOT, "content", "brands");
  return readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .map((name) => JSON.parse(readFileSync(join(dir, name), "utf8")) as StoredBrand);
}

/** The band's entries, in order, from its first copy (the second is the loop's, hidden): a logo's address or a written name. */
async function bandOf(locale: "el" | "en"): Promise<readonly { readonly logo: string | null; readonly name: string }[]> {
  const element = (await HomePage({ locale })) as ReactElement;
  const { container } = renderClient(element, { locale });
  return [...container.querySelectorAll("#home-brands-line > li")].map((item) => {
    const image = item.querySelector("img.fb-home-brand__logo");
    return image === null ? { logo: null, name: item.textContent ?? "" } : { logo: image.getAttribute("src"), name: image.getAttribute("alt") ?? "" };
  });
}

describe("Home's ink band (the owner's «Move it into the brand's record»)", () => {
  it("writes by name every brand whose record says its mark cannot stand on ink, and draws every other brand's logo file", async () => {
    const offInk = new Set(brandRecords().filter((record) => record.logo?.onInk === false).map((record) => record.slug));
    const logos = brandLogos();
    const brands = await linkedBrands();
    expect([...offInk].filter((slug) => logos[slug] !== undefined).length, "a record of a brand with a logo file says so").toBeGreaterThan(0);
    for (const locale of ["el", "en"] as const) {
      const band = await bandOf(locale);
      expect(band.map((entry) => entry.name)).toEqual(brands.map((brand) => brand.name));
      brands.forEach((brand, index) => {
        const drawn = logos[brand.id] !== undefined && !offInk.has(brand.id);
        expect(band[index]?.logo === null, `${locale} ${brand.id}`).toBe(!drawn);
        if (drawn) expect(decodeURIComponent(band[index]?.logo ?? ""), `${locale} ${brand.id}`).toContain(logos[brand.id]);
      });
      cleanup();
    }
  }, 30_000);

  it("is drawn from code that names no brand", () => {
    const slugs = new Set(brandRecords().map((record) => record.slug));
    const dir = join(ROOT, "components", "floor-bath", "home");
    const named = readdirSync(dir)
      .filter((name) => /\.(ts|tsx)$/u.test(name))
      .flatMap((name) => [...readFileSync(join(dir, name), "utf8").matchAll(/["'`]([a-z0-9-]+)["'`]/gu)].map((match) => ({ name, value: match[1] ?? "" })))
      .filter(({ value }) => slugs.has(value));
    expect(named).toEqual([]);
  });
});

describe("inkLogos", () => {
  const logos = { a: "/brands/a.svg", b: "/brands/b.png", c: "/brands/c.svg" };

  it("leaves out the logo of a brand whose mark cannot stand on ink, and keeps every other", () => {
    expect(inkLogos(logos, [{ slug: "b", onInk: false }, { slug: "a", onInk: true }])).toEqual({ a: "/brands/a.svg", c: "/brands/c.svg" });
  });

  it("keeps every logo when no record says so, and ignores a mark with no logo file", () => {
    expect(inkLogos(logos, [])).toEqual(logos);
    expect(inkLogos(logos, [{ slug: "d", onInk: false }])).toEqual(logos);
  });
});
