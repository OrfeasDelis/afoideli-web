// @vitest-environment jsdom
// Empty categories (round 17, D-07: «Hide empty sub-categories; keep empty main categories on Home, at the end of the grid,
// each opening an enquiry»). A sub-category that holds nothing (a tile look, a sanitary ware, and Terrazzo, which the list
// shows as an entry of its own) is left out of the menu panel, the footer and the listing's tabs, and its page answers
// Not found; it appears with its first record. A main category that holds nothing stays on Home, after the entries that
// hold something, and opens the enquiry form preset for it; so does Terrazzo, which the review counted among the
// categories without a collection (R-20). Read from the catalogue as it stands, so that the test holds whatever records
// are added.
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

import SanitarySubPage from "@/app/[locale]/(site)/categories/sanitary/[sub]/page";
import TileSubPage from "@/app/[locale]/(site)/categories/tiles/[sub]/page";
import { cataloguePresence, holds, subShown, type CategoryPresence } from "@/components/prototype/catalogue-records";
import { categoryEntries } from "@/components/prototype/categories";
import { SanitaryView, TilesView } from "@/components/prototype/CategoryViews";
import { categoryHref, categoryNavLinks, navCategories, productsPanelColumns, promotedSubOf, sanitarySubHref, tileSubHref } from "@/components/prototype/nav";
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
    for (const sub of heldSubs("tiles")) expect(links).toContain(tileSubHref(sub, "el"));
    for (const sub of emptySubs("tiles")) expect(links).not.toContain(tileSubHref(sub, "el"));
    for (const sub of heldSubs("sanitary")) expect(links).toContain(sanitarySubHref(sub, "el"));
    for (const sub of emptySubs("sanitary")) expect(links).not.toContain(sanitarySubHref(sub, "el"));
  });

  it("is left out as an entry of its own (Terrazzo) of the menu panel and the footer while it holds nothing", async () => {
    const shown = await subShown("en");
    const terrazzoHeld = holds(presence.get("tiles"), "terrazzo");
    const titles = productsPanelColumns("en", shown).flat().map((group) => group.id);
    expect(titles.includes("terrazzo")).toBe(terrazzoHeld);
    expect(categoryNavLinks("en", shown).some((link) => link.href === tileSubHref("terrazzo", "en"))).toBe(terrazzoHeld);
    // Every main category stays in both.
    for (const category of taxonomy("en")) {
      expect(titles).toContain(category.id);
      expect(categoryNavLinks("en", shown).some((link) => link.href === categoryHref(category.id, "en"))).toBe(true);
    }
  });

  it("keeps every entry without the catalogue's word, as before", () => {
    expect(productsPanelColumns("el").flat().map((group) => group.id)).toContain("terrazzo");
    expect(categoryNavLinks("el")).toHaveLength(navCategories("el").length);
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

  it("answers Not found at its page, and a sub-category that holds something is served", async () => {
    const params = (sub: string, locale = "el") => ({ params: Promise.resolve({ locale, sub }) });
    for (const sub of emptySubs("tiles")) await expect(TileSubPage(params(sub))).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
    for (const sub of emptySubs("sanitary")) await expect(SanitarySubPage(params(sub, "en"))).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
    for (const sub of heldSubs("tiles")) await expect(TileSubPage(params(sub))).resolves.toBeTruthy();
    for (const sub of heldSubs("sanitary")) await expect(SanitarySubPage(params(sub))).resolves.toBeTruthy();
  });
});

describe("Home's categories", () => {
  const isHeld = (id: string): boolean => {
    const promoted = promotedSubOf(id);
    return promoted === undefined ? holds(presence.get(id)) : holds(presence.get(promoted.category), promoted.sub);
  };

  it("list every entry of the list, those that hold something first, in the list's order, then the empty ones, in the list's order", async () => {
    const entries = await categoryEntries("el");
    const order = navCategories("el").map((entry) => entry.id);
    expect(entries.map((entry) => entry.id)).toEqual([...order.filter((id) => isHeld(id)), ...order.filter((id) => !isHeld(id))]);
    expect(entries.map((entry) => entry.id)).toContain("terrazzo");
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
