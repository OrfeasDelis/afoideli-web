// @vitest-environment jsdom
// A maker's logo is kept as public/brands/<the brand's id>.<svg|png|webp>, which lib/brand-logos.ts finds by the brand's id
// (round 17, wave 3; BR-07 in wave 8: the owner's «Fetch the five logos from the makers' sites with the downloader»). Every
// file there is named for a brand the site lists, so that none is drawn for no brand, and the Brands page draws each listed
// brand's file in that brand's cell, in both languages. A file's address carries no escape (proxy.ts answers one 400), so
// its name, like the id, leaves a name's accents off (Ceràmica Ferrés: ceramica-ferres). An SVG logo, a maker's file or the
// mark its own page draws inline taken whole (Ceramica Cielo, Tubes; Zucchetti in wave 9), is one svg element in the SVG
// namespace with a viewBox, so a browser draws it as a picture, and carries no script, event attribute or outside reference.
import "@testing-library/jest-dom/vitest";
import { readdirSync, readFileSync } from "node:fs";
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

  it("are, where SVG, one svg element in the SVG namespace with a viewBox, with no script, event attribute or outside reference", () => {
    const svgs = FILES.filter((file) => file.toLowerCase().endsWith(".svg"));
    expect(svgs.length).toBeGreaterThan(0);
    for (const file of svgs) {
      const text = readFileSync(join(import.meta.dirname, "..", "..", "public", "brands", file), "utf8");
      const root = /^(?:<\?xml[^>]*\?>\s*)?(<svg\b[^>]*>)/u.exec(text.trimStart())?.[1] ?? "";
      expect(root, file).toContain('xmlns="http://www.w3.org/2000/svg"');
      expect(root, file).toMatch(/\sviewBox="[^"]+"/u);
      expect(text.match(/<svg\b/gu), file).toHaveLength(1);
      expect(text.trimEnd().endsWith("</svg>"), file).toBe(true);
      expect(text, file).not.toMatch(/<script\b|<foreignObject\b|\son[a-z]+\s*=|href\s*=\s*["'](?:https?:)?\/\//iu);
    }
  });
});
