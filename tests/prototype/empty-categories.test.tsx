// @vitest-environment jsdom
// Empty categories (round 17, D-07: «Hide empty sub-categories; keep empty main categories on Home, at the end of the grid,
// each opening an enquiry»). A sub-category that holds nothing (a tile look, a sanitary ware, a natural material) is left
// out of the menu panel and the listing's tabs, and its page answers Not found; it appears with its first record. A main
// category that holds nothing stays on Home, after the entries that hold something, and opens the enquiry form preset for
// it. Wave 6: Terrazzo is no longer an entry of its own (the owner moved it under Natural materials), so every entry of the
// list is a category. Read from the catalogue as it stands, so that the test holds whatever records are added.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const navigation = vi.hoisted(() => ({
  notFound: vi.fn((): never => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  }),
  permanentRedirect: vi.fn(),
  redirect: vi.fn(),
}));
vi.mock("next/navigation", () => navigation);
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn(), getTranslations: vi.fn() }));

import NaturalMaterialsSubPage from "@/app/[locale]/(site)/categories/natural-materials/[sub]/page";
import SanitarySubPage from "@/app/[locale]/(site)/categories/sanitary/[sub]/page";
import TileSubPage from "@/app/[locale]/(site)/categories/tiles/[sub]/page";
import { cataloguePresence, holds, subShown, type CategoryPresence } from "@/components/prototype/catalogue-records";
import { categoryEntries } from "@/components/prototype/categories";
import { RecordsCategoryView, SanitaryView, TilesView } from "@/components/prototype/CategoryViews";
import { categoryHref, categoryNavLinks, navCategories, productsPanelColumns, sanitarySubHref, subCategoryHref, tileSubHref } from "@/components/prototype/nav";
import { taxonomy } from "@/lib/content/taxonomy";
import { contactPath } from "@/lib/content/routes";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

/** A category page: its frame is an async server component, rendered here by calling it, as record-reach.test.tsx does. */
async function renderPage(page: Promise<ReactElement>, locale: "el" | "en" = "el"): Promise<HTMLElement> {
  const element = (await page) as ReactElement<Record<string, unknown>>;
  const frame = element.type as (props: Record<string, unknown>) => Promise<ReactElement>;
  return renderClient(await frame(element.props), { locale }).container;
}

let presence: ReadonlyMap<string, CategoryPresence>;
beforeAll(async () => {
  presence = await cataloguePresence("el");
});

const subsOf = (category: string): readonly string[] => taxonomy("el").find((entry) => entry.id === category)?.subs.map((sub) => sub.id) ?? [];
const heldSubs = (category: string): readonly string[] => subsOf(category).filter((sub) => holds(presence.get(category), sub));
const emptySubs = (category: string): readonly string[] => subsOf(category).filter((sub) => !holds(presence.get(category), sub));

describe("the catalogue today", () => {
  it("has empty tile looks, an empty sanitary ware and empty main categories, so that every rule below is exercised", () => {
    expect(emptySubs("tiles").length).toBeGreaterThan(0);
    expect(heldSubs("tiles").length).toBeGreaterThan(0);
    expect(emptySubs("sanitary")).toContain("baths");
    expect(taxonomy("el").filter((category) => !holds(presence.get(category.id))).length).toBeGreaterThan(0);
  });
});

describe("an empty sub-category", () => {
  it("is left out of the menu panel, which keeps those that hold something", async () => {
    const shown = await subShown("el");
    const links = productsPanelColumns("el", shown).flat().flatMap((group) => group.links.map((link) => link.href));
    for (const category of ["tiles", "sanitary", "natural-materials"]) {
      for (const sub of heldSubs(category)) expect(links, sub).toContain(subCategoryHref(category, sub, "el"));
      for (const sub of emptySubs(category)) expect(links, sub).not.toContain(subCategoryHref(category, sub, "el"));
    }
  });

  it("keeps every main category in the menu panel and the footer", async () => {
    const shown = await subShown("en");
    const titles = productsPanelColumns("en", shown).flat().map((group) => group.id);
    for (const category of taxonomy("en")) {
      expect(titles).toContain(category.id);
      expect(categoryNavLinks("en").some((link) => link.href === categoryHref(category.id, "en"))).toBe(true);
    }
    expect(categoryNavLinks("el")).toHaveLength(navCategories("el").length);
  });

  // Wave 6: «Όψη terrazzo» stays a tile look for tiles that imitate terrazzo; no tile record is filed under it today, so it
  // has no tab, menu link or page until one is, while real terrazzo, Matheria, stands under Natural materials.
  it("leaves the tile look «Όψη terrazzo» out while no tile collection is filed under it, and keeps Natural materials' terrazzo", async () => {
    const shown = await subShown("el");
    expect(shown("tiles", "terrazzo")).toBe(holds(presence.get("tiles"), "terrazzo"));
    expect(holds(presence.get("natural-materials"), "natural-terrazzo")).toBe(true);
    const links = productsPanelColumns("el", shown).flat().flatMap((group) => group.links.map((link) => link.href));
    expect(links).toContain("/categories/natural-materials/natural-terrazzo");
    expect(links.includes("/categories/tiles/terrazzo")).toBe(holds(presence.get("tiles"), "terrazzo"));
  });

  it("is left out of the tile listing's tabs", async () => {
    const container = await renderPage(TilesView({ locale: "el" }));
    const tabs = [...container.querySelectorAll("nav.ad-tabs a")].map((link) => link.getAttribute("href"));
    expect(tabs).toEqual(["/categories/tiles", ...heldSubs("tiles").map((sub) => tileSubHref(sub, "el"))]);
  });

  it("is left out of the sanitary ware's tabs", async () => {
    const container = await renderPage(SanitaryView({ locale: "en" }), "en");
    const tabs = [...container.querySelectorAll("nav.ad-tabs a")].map((link) => link.getAttribute("href"));
    expect(tabs).toEqual(["/en/categories/sanitary", ...heldSubs("sanitary").map((sub) => sanitarySubHref(sub, "en"))]);
  });

  it("is left out of the natural materials' tabs", async () => {
    const container = await renderPage(RecordsCategoryView({ id: "natural-materials", locale: "en" }), "en");
    const tabs = [...container.querySelectorAll("nav.ad-tabs a")].map((link) => link.getAttribute("href"));
    expect(tabs).toEqual(["/en/categories/natural-materials", ...heldSubs("natural-materials").map((sub) => subCategoryHref("natural-materials", sub, "en"))]);
  });

  it("answers Not found at its page, and a sub-category that holds something is served", async () => {
    const params = (sub: string, locale = "el") => ({ params: Promise.resolve({ locale, sub }) });
    for (const sub of emptySubs("tiles")) await expect(TileSubPage(params(sub))).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
    for (const sub of emptySubs("sanitary")) await expect(SanitarySubPage(params(sub, "en"))).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
    for (const sub of emptySubs("natural-materials")) await expect(NaturalMaterialsSubPage(params(sub, "en"))).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
    for (const sub of heldSubs("tiles")) await expect(TileSubPage(params(sub))).resolves.toBeTruthy();
    for (const sub of heldSubs("sanitary")) await expect(SanitarySubPage(params(sub))).resolves.toBeTruthy();
    for (const sub of heldSubs("natural-materials")) await expect(NaturalMaterialsSubPage(params(sub))).resolves.toBeTruthy();
  });
});

describe("Home's categories", () => {
  const isHeld = (id: string): boolean => holds(presence.get(id));

  it("list every entry of the list, those that hold something first, in the list's order, then the empty ones, in the list's order", async () => {
    const entries = await categoryEntries("el");
    const order = navCategories("el").map((entry) => entry.id);
    expect(entries.map((entry) => entry.id)).toEqual([...order.filter((id) => isHeld(id)), ...order.filter((id) => !isHeld(id))]);
    expect(entries.map((entry) => entry.id)).not.toContain("terrazzo");
  });

  it("show Natural materials, which holds Matheria, with Euval and Matheria's card, at its page", async () => {
    for (const locale of ["el", "en"] as const) {
      const entry = (await categoryEntries(locale)).find((candidate) => candidate.id === "natural-materials");
      expect(entry?.href).toBe(categoryHref("natural-materials", locale));
      expect(entry?.line).toBe("Euval");
      expect(entry?.image?.src).toBe("/media/euval/matheria/83-10-koren-still.webp");
    }
  });

  it("open the enquiry form preset for an empty entry, and the category's page for the others", async () => {
    for (const locale of ["el", "en"] as const) {
      for (const entry of await categoryEntries(locale)) {
        const own = navCategories(locale).find((candidate) => candidate.id === entry.id)?.href;
        expect(entry.href, entry.id).toBe(isHeld(entry.id) ? own : contactPath(locale, { type: "info", category: entry.id }));
      }
    }
  });
});
