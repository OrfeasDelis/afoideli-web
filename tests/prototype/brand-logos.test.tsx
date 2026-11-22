// @vitest-environment jsdom
// A maker's logo is kept as public/brands/<the brand's id>.<svg|png|webp>, which lib/brand-logos.ts finds by the brand's id
// (round 17, wave 3; BR-07 in wave 8: the owner's «Fetch the five logos from the makers' sites with the downloader»). Every
// file there is named for a brand the site lists, so that none is drawn for no brand, and the Brands page draws each listed
// brand's file in that brand's cell, in both languages. A file's address carries no escape (proxy.ts answers one 400), so
// its name, like the id, leaves a name's accents off (Ceràmica Ferrés: ceramica-ferres).
import "@testing-library/jest-dom/vitest";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { cleanup } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { linkedBrands } from "@/components/prototype/brands";
import { BrandsIndexView } from "@/components/prototype/BrandViews";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

const LOGO_FILE = /\.(svg|png|webp)$/iu;
const FILES = readdirSync(join(import.meta.dirname, "..", "..", "public", "brands")).filter((file) => LOGO_FILE.test(file));
const idOf = (file: string): string => file.replace(LOGO_FILE, "").toLowerCase();

describe("the brand logos", () => {
  it("are each named for a brand the site lists, with a name an address carries without an escape", async () => {
    const ids = new Set((await linkedBrands()).map((brand) => brand.id));
    expect(FILES.length).toBeGreaterThan(0);
    for (const file of FILES) {
      expect(ids.has(idOf(file)), file).toBe(true);
      expect(encodeURI(`/brands/${file}`), file).toBe(`/brands/${file}`);
    }
  });

  it("are each drawn in their brand's cell on the Brands page, in both languages", async () => {
    const brands = await linkedBrands();
    for (const locale of ["el", "en"] as const) {
      const page = (await BrandsIndexView({ locale })) as ReactElement;
      const { container } = renderClient(page, { locale });
      const cells = [...container.querySelectorAll(".brand-card")];
      for (const file of FILES) {
        const at = brands.findIndex((brand) => brand.id === idOf(file));
        const source = cells[at]?.querySelector(".brand-card-logo img")?.getAttribute("src") ?? "";
        expect(decodeURIComponent(source), `${locale} ${file}`).toContain(`/brands/${file}`);
      }
      cleanup();
    }
  });
});
