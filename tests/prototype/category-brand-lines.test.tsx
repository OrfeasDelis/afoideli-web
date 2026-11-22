// @vitest-environment jsdom
// Home's category tiles name brands (round 17, wave 8, BR-04; the owner's answer of 2026-11-22: only brands with published
// collections, which in the review stage means the collections the stage shows): a tile names exactly the brands of the
// collections its category's page lists, in the order of the brand list (the owner's seventeen, then the others), and a
// category that lists none names no brand, on Home and on its own page. Read from the records, so a brand appears on a
// tile with its first collection and never before.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ notFound: vi.fn(), permanentRedirect: vi.fn(), redirect: vi.fn(), usePathname: (): string | null => null }));
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn(), getTranslations: vi.fn() }));

import { linkedBrands } from "@/components/prototype/brands";
import { categoryCollections } from "@/components/prototype/catalogue-records";
import { categoryEntries } from "@/components/prototype/categories";
import { EmptyCategoryView } from "@/components/prototype/CategoryViews";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

/** The line a category's tile should read: the brands of the collections its page lists, in the brand list's order. */
async function expectedLine(category: string): Promise<string> {
  const listed = new Set((await categoryCollections(category, "el")).map(({ view }) => view.brand.slug));
  return (await linkedBrands())
    .filter((brand) => listed.has(brand.id))
    .map((brand) => brand.name)
    .join(" · ");
}

describe("the brands on Home's category tiles (BR-04)", () => {
  it("name exactly the brands of the collections each category lists, in the brand list's order, in both languages", async () => {
    for (const locale of ["el", "en"] as const) {
      for (const entry of await categoryEntries(locale)) expect(entry.line, `${entry.id} ${locale}`).toBe(await expectedLine(entry.id));
    }
  }, 30_000);

  it("name no brand on a category that lists no collection, on Home and on its own page", async () => {
    const entries = await categoryEntries("el");
    const bare = [];
    for (const entry of entries) if ((await categoryCollections(entry.id, "el")).length === 0) bare.push(entry);
    expect(bare.length).toBeGreaterThan(0);
    for (const entry of bare) {
      expect(entry.line, entry.id).toBe("");
      cleanup();
      const element = (await EmptyCategoryView({ id: entry.id, locale: "el" })) as ReactElement<Record<string, unknown>>;
      const frame = element.type as (props: Record<string, unknown>) => Promise<ReactElement>;
      const { container } = renderClient(await frame(element.props), { locale: "el" });
      expect(container.querySelector(".ad-brand-label"), entry.id).toBeNull();
    }
  }, 30_000);
});
